# kit/shells/

A shell is the frame of a page (the App Shell): a light-DOM element whose regions are the page's landmarks, such as a sidebar and the author's `<main>`. It is the highest kit layer: it uses components and patterns; nothing in the kit uses it.

```
registry.ts                         every shell
<id>/<id>.js                        the class: importing it registers nothing
<id>/<id>.define.js                 registers it, after the define files of what it uses and of its private components
<id>/<id>.css                       its look, in the cascade layer `kit`
<id>/<id>.manifest.ts               its contract, typed by LayerManifest (kit/manifest.ts)
<id>/components/registry.ts         its private components, if it has any
<id>/components/<c>/                one private component, tagged shell-<id>-<c> (shell-app-sidebar)
```
