#!/bin/bash

# color codes
RED=31
GREEN=32
YELLOW=33
BLUE=34
MAGENTA=35
CYAN=36
DEFAULT=0

log_with_color() {
    local message="$1"
    local color_code="$2"
    echo -e "\e[${color_code}m${message}\e[0m"
}

log_with_color "* STARTING ..." $GREEN

SENTINEL_FILE="/bundler/.initialized.keep"

# create bundler temp to install in verdaccio
create_bundler_temp() {
    local target="$1"
    local folder="$2"
    rm -rf $folder
    mkdir -p $folder
    cd /$target
    tar cf - --exclude='.git' --exclude='node_modules' . | (cd ../$folder && tar xvf -) > /dev/null 2>&1
    cd /
}

# TODO: improve this init check
if test -f $SENTINEL_FILE; then
    log_with_color "Container already initialized!" $CYAN
    log_with_color "* Bundler version:" $GREEN
    npx --yes --registry=http://verdaccio:4873 @aziontech/bundler@latest --version
else
    log_with_color "Container NOT initialized! Initializing container ..." $YELLOW

    # fetch the templates and samples the e2e projects are created from (see TEMPLATES_* and SAMPLES_DIR in
    # docker-compose.yml). The tests only know /templates and /samples, so the repository can change
    # without touching them
    : "${TEMPLATES_REPO:?TEMPLATES_REPO is not set}" "${TEMPLATES_REF:?TEMPLATES_REF is not set}" "${TEMPLATES_DIR:?TEMPLATES_DIR is not set}" "${SAMPLES_DIR:?SAMPLES_DIR is not set}"
    log_with_color "* Fetch templates and samples ($TEMPLATES_REPO @ $TEMPLATES_REF)" $GREEN
    rm -rf /templates-repo /templates /samples /projects
    mkdir -p /templates-repo /projects
    cd /templates-repo
    git init -q
    git remote add origin "$TEMPLATES_REPO"
    git fetch -q --depth 1 origin "$TEMPLATES_REF"
    git checkout -q FETCH_HEAD
    ln -s "/templates-repo/$TEMPLATES_DIR" /templates
    ln -s "/templates-repo/$SAMPLES_DIR" /samples
    cd /

    # create a temp workspace to install the bundler. The bundler resolves the private
    # @aziontech/bundler-telemetry package through the workspace (it is bundled at build time), so
    # both packages are copied into it
    BUNDLER_TEMP=bundler-temp
    rm -rf /$BUNDLER_TEMP
    mkdir -p /$BUNDLER_TEMP/packages
    printf 'packages:\n  - packages/*\n' > /$BUNDLER_TEMP/pnpm-workspace.yaml
    create_bundler_temp /bundler $BUNDLER_TEMP/packages/bundler
    create_bundler_temp /bundler-telemetry $BUNDLER_TEMP/packages/bundler-telemetry

    # install bundler temp locally
    log_with_color "* Install Bundler" $GREEN
    cd /$BUNDLER_TEMP/packages/bundler
    pnpm install

    # compile bundler
    log_with_color "* Compile Bundler" $GREEN
    pnpm build

    # login in verdaccio registry
    log_with_color "* Login in verdaccio" $GREEN
    npx --yes npm-cli-login -u test -p 1234 -e test@domain.test -r http://verdaccio:4873

    # publish bundler in verdaccio
    log_with_color "* Publish Bundler in verdaccio" $GREEN
    npm publish --registry http://verdaccio:4873
    npm info @aziontech/bundler --json --registry http://verdaccio:4873
    log_with_color "* Bundler version:" $GREEN
    npx --yes --registry=http://verdaccio:4873 @aziontech/bundler@latest --version

    cd /

    echo "OK" > "$SENTINEL_FILE"

    log_with_color "* DONE!" $GREEN
fi
