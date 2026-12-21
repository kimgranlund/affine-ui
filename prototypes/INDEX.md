# prototypes/

A prototype is a trial of an idea on the kit: a page that tries something before anyone decides it. It is not part of the system. Nothing depends on it, the catalog and the index never list it, and no check holds it to a manifest. This folder may move outside the repo later (D60), so nothing outside it may point in.

```
registry.ts        every prototype: id, name, one sentence, status, date, and for a promoted one what it became; its type is declared there
<id>/index.html    the prototype's page, served by `npm run serve` at its folder's address
<id>/…             its own scripts and stylesheets, if it needs any
```
