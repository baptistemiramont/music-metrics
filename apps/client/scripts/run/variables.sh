#!/bin/sh
set -e

if [[ "$NODE_ENV" == "development" ]]
then
    # Modify the dev file
    VAR_PATH="/app/apps/client/public"
else
    # Modify the built file
    VAR_PATH="/app/apps/client/build"
fi

cp "$VAR_PATH/variables-template.js" "$VAR_PATH/variables.js"

if [[ -z "$API_ENDPOINT" ]]
then
    echo "API_ENDPOINT is not defined, web app won't work"
    exit 1
fi

echo "Setting API Endpoint to '$API_ENDPOINT'"
sed -i "s;__API_ENDPOINT__;$API_ENDPOINT;g" "$VAR_PATH/variables.js"

# The landing page (landing/plugin.ts) takes the place of index.html where its
# address is given, and is not served elsewhere. Kept out of the folder served,
# it is put back whole by a restart.
LANDING_PATH="/app/apps/client/landing-build"
PAGES="$VAR_PATH/index.html"

if [[ -d "$VAR_PATH/landing" ]]
then
    rm -rf "$LANDING_PATH"
    mv "$VAR_PATH/landing" "$LANDING_PATH"
fi

if [[ -n "$LANDING_URL" && -d "$LANDING_PATH" ]]
then
    LANDING_URL=${LANDING_URL%/}
    echo "Showing the landing page at '$LANDING_URL'"
    cp -R "$LANDING_PATH/." "$VAR_PATH/"
    PAGES="$PAGES $VAR_PATH/fr.html"
    sed -i -e "s;__LANDING_URL__;$LANDING_URL;g" -e "s;__API_ENDPOINT__;$API_ENDPOINT;g" $PAGES "$VAR_PATH/robots.txt" "$VAR_PATH/sitemap.xml"
fi

# Editing meta image urls
sed -i "s;image\" content=\"\(.[^\"]*\);image\" content=\"$API_ENDPOINT/static/music_metrics_1200.png;g" $PAGES

# Proving the ownership of the site to Google Search Console, left empty by default
sed -i "s;google-site-verification\" content=\"[^\"]*;google-site-verification\" content=\"$GOOGLE_SITE_VERIFICATION;g" $PAGES

# Restricting connect-src to API_ENDPOINT with a trailing /, or to * if hostname has an _
CSP_CONNECT_SRC=$API_ENDPOINT
if [[ "$CSP_CONNECT_SRC" == *_*.*.* ]]
then
    echo "It seems that your subdomain has an underscore in it, falling back to less strict CSP"
    CSP_CONNECT_SRC="*"
elif ! echo "$CSP_CONNECT_SRC" | grep -q "/$"
then
    CSP_CONNECT_SRC="$CSP_CONNECT_SRC/"
fi

sed -i "s#connect-src \(.*\);#connect-src 'self' $CSP_CONNECT_SRC;#g" $PAGES

# Handling frame-ancestors preferences
SERVE_CONFIG_PATH="/app/apps/client/scripts/run/serve.json"

if [[ -z "$FRAME_ANCESTORS" ]]
then
    FRAME_ANCESTORS="'none'"
elif [[ "$FRAME_ANCESTORS" == "i-want-a-security-vulnerability-and-want-to-allow-all-frame-ancestors" ]]
then
    FRAME_ANCESTORS="*"
else
    FRAME_ANCESTORS=${FRAME_ANCESTORS//,/ }
fi

sed -i "s#frame-ancestors \(.*\);#frame-ancestors $FRAME_ANCESTORS;#g" "$SERVE_CONFIG_PATH"
