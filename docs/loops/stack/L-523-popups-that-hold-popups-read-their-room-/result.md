# L-523: result

Status: record.

The reads `followRoom` has waiting in a window run in one frame, the outermost popup's first. A read that throws is reported and keeps none from its own, as when each had its own frame; a follower stopped by a read before it is not read.
Red first: the order test in Chromium and WebKit (`expected "a b c", got "c b a"`), and "ui-menu: rtl: a submenu's chevron points to the side its submenu is drawn on" in WebKit, as the nightly had it.
The code review found one fault, fixed here with the test red first: the first version ordered the popups by the document, but a tooltip may be written before the popover that holds its trigger, so the order is by the anchors.
