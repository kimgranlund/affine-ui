# kit/blocks/

A block is a light-DOM element that composes components into one piece of a page; `registry.ts` lists them, among them `block-jig` (the jig's script) and `block-trigger` (the floating trigger, with its private `block-trigger-handle`). The page writes its regions as `data-part` children; the block wires them.

```
registry.ts                         every block
<id>/<id>.js                        the class: importing it registers nothing
<id>/<id>.define.js                 registers it, after the define files of what it uses and of its private components
<id>/<id>.css                       its look, in the cascade layer `kit`
<id>/<id>.manifest.ts               its contract, typed by LayerManifest (kit/manifest.ts)
<id>/components/registry.ts         its private components, if it has any
<id>/components/<c>/                one private component: a class, a define file, a CSS file and a manifest, as in kit/components
```
