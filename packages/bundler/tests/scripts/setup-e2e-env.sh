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

#  isolate examples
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

    # log_with_color "* Isolate examples" $GREEN
    cp -r /bundler/examples/examples /examples/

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

    # install puppeteer browsers
    log_with_color "* Install Puppeteer browsers" $GREEN
    npx --yes puppeteer browsers install chrome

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
