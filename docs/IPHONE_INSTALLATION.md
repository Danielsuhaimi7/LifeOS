# iPhone installation

LifeOS includes a standalone web app manifest, PNG icons and Apple touch icon
metadata. The mobile layout respects iPhone safe areas and adapts in landscape.

Once the connected app is hosted at an address accessible on the iPhone

1. Open the LifeOS website in Safari
2. Tap Share and choose Add to Home Screen
3. Turn on Open as Web App if shown, then tap Add
4. Open LifeOS from the Home Screen

Apple's instructions are available in the [iPhone user guide](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios).

The PC test address `127.0.0.1:5180` belongs to the PC and cannot be used as the
iPhone's LifeOS address. Hosting remains undeployed. The local test workspace is
separate from the connected app and is not included in the hosted installation.
Offline operation and background notifications are not provided by this ticket.

The icon source is `frontend/public/icons/lifeos.svg`. On Windows, regenerate
the PNG files with `./frontend/scripts/generate-pwa-icons.ps1`.
