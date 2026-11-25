// @ts-check
/** The site's router: a hash `#/<path>` picks `template[data-route="/<path>"]`, cloned into `main#page`, so only one page's components are connected at a time.
 *  It sets the document title from the template, focuses the page's h1 after a navigation, and falls back to Home for a path no template holds.
 *  A hash that does not start with `#/` (a link inside a specimen, `#p2`) is not a route: after the page is shown it changes nothing, and on the first load the page shows Home. */

// The package's own name: the build pastes this file into a bundle whose root is the repo, and the layer check reads it from site/, and both resolve `affine-ui/…` through package.json's exports.
import { registerIcons, setIconSource } from 'affine-ui/components/icon/icon.js';
import { openDialog } from 'affine-ui/core/dialog.js';
import { fitSpecimens } from 'affine-ui/core/specimens.js';
import { announce } from 'affine-ui/core/live.js';

/** Every icon the site's specimens name, Phosphor (MIT licence), @phosphor-icons/core 2.1.1, the path data of each file as ui-icon keeps it, in the three weights the sizes draw in (ui-icon's WEIGHTS: bold for sm, regular for md, light for lg): a published page may not reach the CDN.
 *  A specimen that names another icon, or a size whose weight is missing, draws nothing (the source is turned off below, and check fails on an empty ui-icon); add its paths here, in all three. */
registerIcons({
  "text-b": "M185.08,114.46A48,48,0,0,0,148,36H80A12,12,0,0,0,68,48V200a12,12,0,0,0,12,12h80a52,52,0,0,0,25.08-97.54ZM92,60h56a24,24,0,0,1,0,48H92Zm68,128H92V132h68a28,28,0,0,1,0,56Z",
  "text-italic": "M204,56a12,12,0,0,1-12,12H160.65l-40,120H144a12,12,0,0,1,0,24H64a12,12,0,0,1,0-24H95.35l40-120H112a12,12,0,0,1,0-24h80A12,12,0,0,1,204,56Z",
  "text-underline": "M204,224a12,12,0,0,1-12,12H64a12,12,0,0,1,0-24H192A12,12,0,0,1,204,224Zm-76-28a68.07,68.07,0,0,0,68-68V56a12,12,0,0,0-24,0v72a44,44,0,0,1-88,0V56a12,12,0,0,0-24,0v72A68.07,68.07,0,0,0,128,196Z",
  download: "M71.51,88.49a12,12,0,0,1,17-17L116,99V24a12,12,0,0,1,24,0V99l27.51-27.52a12,12,0,0,1,17,17l-48,48a12,12,0,0,1-17,0ZM224,116H188a12,12,0,0,0,0,24h32v56H36V140H68a12,12,0,0,0,0-24H32a20,20,0,0,0-20,20v64a20,20,0,0,0,20,20H224a20,20,0,0,0,20-20V136A20,20,0,0,0,224,116Zm-20,52a16,16,0,1,0-16,16A16,16,0,0,0,204,168Z",
  "envelope-simple": "M224,44H32A12,12,0,0,0,20,56V192a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A12,12,0,0,0,224,44ZM193.15,68,128,127.72,62.85,68ZM44,188V83.28l75.89,69.57a12,12,0,0,0,16.22,0L212,83.28V188Z",
  file: "M216.49,79.52l-56-56A12,12,0,0,0,152,20H56A20,20,0,0,0,36,40V216a20,20,0,0,0,20,20H200a20,20,0,0,0,20-20V88A12,12,0,0,0,216.49,79.52ZM160,57l23,23H160ZM60,212V44h76V92a12,12,0,0,0,12,12h48V212Z",
  globe: "M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,187a113.4,113.4,0,0,1-20.39-35h40.82a116.94,116.94,0,0,1-10,20.77A108.61,108.61,0,0,1,128,207Zm-26.49-59a135.42,135.42,0,0,1,0-40h53a135.42,135.42,0,0,1,0,40ZM44,128a83.49,83.49,0,0,1,2.43-20H77.25a160.63,160.63,0,0,0,0,40H46.43A83.49,83.49,0,0,1,44,128Zm84-79a113.4,113.4,0,0,1,20.39,35H107.59a116.94,116.94,0,0,1,10-20.77A108.61,108.61,0,0,1,128,49Zm50.73,59h30.82a83.52,83.52,0,0,1,0,40H178.75a160.63,160.63,0,0,0,0-40Zm20.77-24H173.71a140.82,140.82,0,0,0-15.5-34.36A84.51,84.51,0,0,1,199.52,84ZM97.79,49.64A140.82,140.82,0,0,0,82.29,84H56.48A84.51,84.51,0,0,1,97.79,49.64ZM56.48,172H82.29a140.82,140.82,0,0,0,15.5,34.36A84.51,84.51,0,0,1,56.48,172Zm101.73,34.36A140.82,140.82,0,0,0,173.71,172h25.81A84.51,84.51,0,0,1,158.21,206.36Z",
  info: "M108,84a16,16,0,1,1,16,16A16,16,0,0,1,108,84Zm128,44A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Zm-72,36.68V132a20,20,0,0,0-20-20,12,12,0,0,0-4,23.32V168a20,20,0,0,0,20,20,12,12,0,0,0,4-23.32Z",
  "magnifying-glass": "M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z",
  plus: "M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z",
  ruler: "M238.15,70.54,185.46,17.86a20,20,0,0,0-28.29,0L17.85,157.17a20,20,0,0,0,0,28.29l52.69,52.68a20,20,0,0,0,28.29,0L238.15,98.83A20,20,0,0,0,238.15,70.54ZM84.68,218.34l-47-47L64,145l23.52,23.52a12,12,0,0,0,17-17L81,128l15-15,23.51,23.52a12,12,0,0,0,17-17L113,96l15-15,23.52,23.52a12,12,0,0,0,17-17L145,64l26.35-26.34,47,47Z",
  trash: "M216,48H180V36A28,28,0,0,0,152,8H104A28,28,0,0,0,76,36V48H40a12,12,0,0,0,0,24h4V208a20,20,0,0,0,20,20H192a20,20,0,0,0,20-20V72h4a12,12,0,0,0,0-24ZM100,36a4,4,0,0,1,4-4h48a4,4,0,0,1,4,4V48H100Zm88,168H68V72H188ZM116,104v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm48,0v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Z",
  tray: "M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28Zm-4,24v92H179.31a19.86,19.86,0,0,0-14.14,5.86L147,168H109L90.83,149.86A19.86,19.86,0,0,0,76.69,144H52V52ZM52,204V168H75l18.14,18.14A19.86,19.86,0,0,0,107.31,192h41.38a19.86,19.86,0,0,0,14.14-5.86L181,168h23v36Z",
  user: "M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z",
}, 'bold');
registerIcons({
  "text-b": "M178.48,115.7A44,44,0,0,0,148,40H80a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8h80a48,48,0,0,0,18.48-92.3ZM88,56h60a28,28,0,0,1,0,56H88Zm72,136H88V128h72a32,32,0,0,1,0,64Z",
  "text-italic": "M200,56a8,8,0,0,1-8,8H157.77L115.1,192H144a8,8,0,0,1,0,16H64a8,8,0,0,1,0-16H98.23L140.9,64H112a8,8,0,0,1,0-16h80A8,8,0,0,1,200,56Z",
  "text-underline": "M200,224a8,8,0,0,1-8,8H64a8,8,0,0,1,0-16H192A8,8,0,0,1,200,224Zm-72-24a64.07,64.07,0,0,0,64-64V56a8,8,0,0,0-16,0v80a48,48,0,0,1-96,0V56a8,8,0,0,0-16,0v80A64.07,64.07,0,0,0,128,200Z",
  download: "M240,136v64a16,16,0,0,1-16,16H32a16,16,0,0,1-16-16V136a16,16,0,0,1,16-16H72a8,8,0,0,1,0,16H32v64H224V136H184a8,8,0,0,1,0-16h40A16,16,0,0,1,240,136Zm-117.66-2.34a8,8,0,0,0,11.32,0l48-48a8,8,0,0,0-11.32-11.32L136,108.69V24a8,8,0,0,0-16,0v84.69L85.66,74.34A8,8,0,0,0,74.34,85.66ZM200,168a12,12,0,1,0-12,12A12,12,0,0,0,200,168Z",
  "envelope-simple": "M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z",
  file: "M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Z",
  globe: "M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm88,104a87.61,87.61,0,0,1-3.33,24H174.16a157.44,157.44,0,0,0,0-48h38.51A87.61,87.61,0,0,1,216,128ZM102,168H154a115.11,115.11,0,0,1-26,45A115.27,115.27,0,0,1,102,168Zm-3.9-16a140.84,140.84,0,0,1,0-48h59.88a140.84,140.84,0,0,1,0,48ZM40,128a87.61,87.61,0,0,1,3.33-24H81.84a157.44,157.44,0,0,0,0,48H43.33A87.61,87.61,0,0,1,40,128ZM154,88H102a115.11,115.11,0,0,1,26-45A115.27,115.27,0,0,1,154,88Zm52.33,0H170.71a135.28,135.28,0,0,0-22.3-45.6A88.29,88.29,0,0,1,206.37,88ZM107.59,42.4A135.28,135.28,0,0,0,85.29,88H49.63A88.29,88.29,0,0,1,107.59,42.4ZM49.63,168H85.29a135.28,135.28,0,0,0,22.3,45.6A88.29,88.29,0,0,1,49.63,168Zm98.78,45.6a135.28,135.28,0,0,0,22.3-45.6h35.66A88.29,88.29,0,0,1,148.41,213.6Z",
  info: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z",
  "magnifying-glass": "M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z",
  plus: "M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z",
  ruler: "M235.32,73.37,182.63,20.69a16,16,0,0,0-22.63,0L20.68,160a16,16,0,0,0,0,22.63l52.69,52.68a16,16,0,0,0,22.63,0L235.32,96A16,16,0,0,0,235.32,73.37ZM84.68,224,32,171.31l32-32,26.34,26.35a8,8,0,0,0,11.32-11.32L75.31,128,96,107.31l26.34,26.35a8,8,0,0,0,11.32-11.32L107.31,96,128,75.31l26.34,26.35a8,8,0,0,0,11.32-11.32L139.31,64l32-32L224,84.69Z",
  trash: "M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z",
  tray: "M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,16V152h-28.7A15.86,15.86,0,0,0,168,156.69L148.69,176H107.31L88,156.69A15.86,15.86,0,0,0,76.69,152H48V48Zm0,160H48V168H76.69L96,187.31A15.86,15.86,0,0,0,107.31,192h41.38A15.86,15.86,0,0,0,160,187.31L179.31,168H208v40Z",
  user: "M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z",
}, 'regular');
registerIcons({
  "text-b": "M174.69,116.41A42,42,0,0,0,148,42H80a6,6,0,0,0-6,6V200a6,6,0,0,0,6,6h80a46,46,0,0,0,14.69-89.59ZM86,54h62a30,30,0,0,1,0,60H86Zm74,140H86V126h74a34,34,0,0,1,0,68Z",
  "text-italic": "M198,56a6,6,0,0,1-6,6H156.32l-44,132H144a6,6,0,0,1,0,12H64a6,6,0,0,1,0-12H99.68l44-132H112a6,6,0,0,1,0-12h80A6,6,0,0,1,198,56Z",
  "text-underline": "M198,224a6,6,0,0,1-6,6H64a6,6,0,0,1,0-12H192A6,6,0,0,1,198,224Zm-70-26a62.07,62.07,0,0,0,62-62V56a6,6,0,0,0-12,0v80a50,50,0,0,1-100,0V56a6,6,0,0,0-12,0v80A62.07,62.07,0,0,0,128,198Z",
  download: "M238,136v64a14,14,0,0,1-14,14H32a14,14,0,0,1-14-14V136a14,14,0,0,1,14-14H72a6,6,0,0,1,0,12H32a2,2,0,0,0-2,2v64a2,2,0,0,0,2,2H224a2,2,0,0,0,2-2V136a2,2,0,0,0-2-2H184a6,6,0,0,1,0-12h40A14,14,0,0,1,238,136Zm-114.24-3.76a6,6,0,0,0,8.48,0l48-48a6,6,0,0,0-8.48-8.48L134,113.51V24a6,6,0,0,0-12,0v89.51L84.24,75.76a6,6,0,0,0-8.48,8.48ZM198,168a10,10,0,1,0-10,10A10,10,0,0,0,198,168Z",
  "envelope-simple": "M224,50H32a6,6,0,0,0-6,6V192a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A6,6,0,0,0,224,50ZM208.58,62,128,135.86,47.42,62ZM216,194H40a2,2,0,0,1-2-2V69.64l86,78.78a6,6,0,0,0,8.1,0L218,69.64V192A2,2,0,0,1,216,194Z",
  file: "M212.24,83.76l-56-56A6,6,0,0,0,152,26H56A14,14,0,0,0,42,40V216a14,14,0,0,0,14,14H200a14,14,0,0,0,14-14V88A6,6,0,0,0,212.24,83.76ZM158,46.48,193.52,82H158ZM200,218H56a2,2,0,0,1-2-2V40a2,2,0,0,1,2-2h90V88a6,6,0,0,0,6,6h50V216A2,2,0,0,1,200,218Z",
  globe: "M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26Zm81.57,64H169.19a132.58,132.58,0,0,0-25.73-50.67A90.29,90.29,0,0,1,209.57,90ZM218,128a89.7,89.7,0,0,1-3.83,26H171.81a155.43,155.43,0,0,0,0-52h42.36A89.7,89.7,0,0,1,218,128Zm-90,87.83a110,110,0,0,1-15.19-19.45A124.24,124.24,0,0,1,99.35,166h57.3a124.24,124.24,0,0,1-13.46,30.38A110,110,0,0,1,128,215.83ZM96.45,154a139.18,139.18,0,0,1,0-52h63.1a139.18,139.18,0,0,1,0,52ZM38,128a89.7,89.7,0,0,1,3.83-26H84.19a155.43,155.43,0,0,0,0,52H41.83A89.7,89.7,0,0,1,38,128Zm90-87.83a110,110,0,0,1,15.19,19.45A124.24,124.24,0,0,1,156.65,90H99.35a124.24,124.24,0,0,1,13.46-30.38A110,110,0,0,1,128,40.17Zm-15.46-.84A132.58,132.58,0,0,0,86.81,90H46.43A90.29,90.29,0,0,1,112.54,39.33ZM46.43,166H86.81a132.58,132.58,0,0,0,25.73,50.67A90.29,90.29,0,0,1,46.43,166Zm97,50.67A132.58,132.58,0,0,0,169.19,166h40.38A90.29,90.29,0,0,1,143.46,216.67Z",
  info: "M142,176a6,6,0,0,1-6,6,14,14,0,0,1-14-14V128a2,2,0,0,0-2-2,6,6,0,0,1,0-12,14,14,0,0,1,14,14v40a2,2,0,0,0,2,2A6,6,0,0,1,142,176ZM124,94a10,10,0,1,0-10-10A10,10,0,0,0,124,94Zm106,34A102,102,0,1,1,128,26,102.12,102.12,0,0,1,230,128Zm-12,0a90,90,0,1,0-90,90A90.1,90.1,0,0,0,218,128Z",
  "magnifying-glass": "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z",
  plus: "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z",
  ruler: "M233.91,74.79,181.22,22.1a14,14,0,0,0-19.8,0L22.09,161.41a14,14,0,0,0,0,19.8L74.78,233.9a14,14,0,0,0,19.8,0L233.91,94.59A14,14,0,0,0,233.91,74.79ZM225.42,86.1,86.1,225.41h0a2,2,0,0,1-2.83,0L30.58,172.73a2,2,0,0,1,0-2.83L64,136.48l27.76,27.76a6,6,0,1,0,8.48-8.48L72.48,128,96,104.48l27.76,27.76a6,6,0,0,0,8.48-8.48L104.48,96,128,72.49l27.76,27.75a6,6,0,0,0,8.48-8.48L136.49,64,169.9,30.59a2,2,0,0,1,2.83,0l52.69,52.68A2,2,0,0,1,225.42,86.1Z",
  trash: "M216,50H174V40a22,22,0,0,0-22-22H104A22,22,0,0,0,82,40V50H40a6,6,0,0,0,0,12H50V208a14,14,0,0,0,14,14H192a14,14,0,0,0,14-14V62h10a6,6,0,0,0,0-12ZM94,40a10,10,0,0,1,10-10h48a10,10,0,0,1,10,10V50H94ZM194,208a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V62H194ZM110,104v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Zm48,0v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Z",
  tray: "M208,34H48A14,14,0,0,0,34,48V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V48A14,14,0,0,0,208,34ZM48,46H208a2,2,0,0,1,2,2V154H179.31a13.94,13.94,0,0,0-9.9,4.1L150.1,177.41a2,2,0,0,1-1.41.59H107.31a2,2,0,0,1-1.41-.58L86.59,158.1a13.94,13.94,0,0,0-9.9-4.1H46V48A2,2,0,0,1,48,46ZM208,210H48a2,2,0,0,1-2-2V166H76.69a2,2,0,0,1,1.41.58L97.41,185.9a13.94,13.94,0,0,0,9.9,4.1h41.38a13.94,13.94,0,0,0,9.9-4.1l19.31-19.31a2,2,0,0,1,1.41-.59H210v42A2,2,0,0,1,208,210Z",
  user: "M229.19,213c-15.81-27.32-40.63-46.49-69.47-54.62a70,70,0,1,0-63.44,0C67.44,166.5,42.62,185.67,26.81,213a6,6,0,1,0,10.38,6C56.4,185.81,90.34,166,128,166s71.6,19.81,90.81,53a6,6,0,1,0,10.38-6ZM70,96a58,58,0,1,1,58,58A58.07,58.07,0,0,1,70,96Z",
}, 'light');

// The site is one file in a frame that may have no network: an icon not registered above draws nothing rather than asking the CDN.
setIconSource(null);
const main = /** @type {HTMLElement} */ (document.getElementById('page'));
let shown = /** @type {string | null} */ (null);
/** Stops the specimens' measuring of the page shown (kit/core/specimens.js): a specimen wider than its span takes a row of its own, and a row draws one rule. */
let fitting = /** @type {(() => void) | null} */ (null);

// The bar's tab the route is under carries aria-current="page": the first segment of the path, with the shells under Blocks (the pairs are site/copy.mjs's TABS, written into each link's href). Home has no tab: the wordmark, its link, carries it there.
const UNDER = { shells: 'blocks' };
/** @param {string} path */
function current(path) {
  const section = path === '/' ? '/' : `/${UNDER[path.split('/')[1]] ?? path.split('/')[1]}`;
  for (const a of document.querySelectorAll('.site-bar a[href]')) {
    if (a.getAttribute('href') === `#${section}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

// The bar is one line while its parts fit side by side, and two when they do not: the tabs then drop to a line of their own, as a whole, and wrap there onto whole lines from the left edge (site.css, [data-fold]).
// A flex wrap cannot say it: it would drop the last item, which is the Settings item and the version, not the tabs. So the natural widths (the wordmark, the tabs, the end group, each as wide as its content) and the gaps between them are measured against the bar's own width, whenever any of them changes.
const bar = /** @type {HTMLElement} */ (document.querySelector('.site-bar'));
function fold() {
  const mark = bar.querySelector(':scope > a'), nav = bar.querySelector(':scope > block-nav-menu'), end = bar.querySelector(':scope > .site-end');
  if (!mark || !nav || !end) return;
  const was = bar.hasAttribute('data-fold');
  bar.removeAttribute('data-fold');
  const cs = getComputedStyle(bar), gap = parseFloat(cs.columnGap) || 0;
  const room = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const need = mark.getBoundingClientRect().width + nav.getBoundingClientRect().width + end.getBoundingClientRect().width + 2 * gap;
  const now = need > room + 0.01;
  if (now) bar.setAttribute('data-fold', ''); else bar.removeAttribute('data-fold');
  // The bar's height as laid out, which the Settings popover's cap gives up while the bar is folded (site.css). Measured, as the fold is: anchor-size() would say it, and in WebKit a press in the popover then resets its scroll (L-029).
  document.documentElement.style.setProperty('--site-bar-block-size', `${bar.getBoundingClientRect().height}px`);
  return was !== now;
}
// An observer's callback must not change what it observes in the same frame (the browser reports a loop), so the measure waits for the next one.
let queued = false;
const refold = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fold(); }); };
const watch = new ResizeObserver(refold);
watch.observe(bar);
for (const part of bar.children) watch.observe(part);
document.fonts?.ready.then(() => { fold(); });
fold();

// The h1 a navigation focuses shows the focus ring after a key and none after a pointer (L-026): each engine guesses :focus-visible for a script's focus() its own way
// (Firefox not after Enter, WebKit after a click on a bar tab), so the input decides, given as focus()'s focusVisible.
// Only input since the last navigation counts (L-029): each hashchange reads it and clears it, whether or not it shows a page. The browser's Back and Forward buttons put no input in the page,
// so after them the h1 draws no ring, every time, as after a pointer; a key shortcut for Back reaches the page as a keydown first, and rings it.
let keyed = false;
addEventListener('keydown', () => { keyed = true; }, true);
addEventListener('pointerdown', () => { keyed = false; }, true);
/** The navigation's cause, read once: a key since the last navigation, and the slate is clean for the next. */
const cause = () => { const k = keyed; keyed = false; return k; };
/** @param {boolean} ring */
const focusHead = (ring) => /** @type {HTMLElement | null} */ (main.querySelector('h1'))?.focus(/** @type {FocusOptions} */ ({ focusVisible: ring }));

/** @param {boolean | null} ring the h1's focus ring after the navigation; null does not focus it */
function route(ring = null, first = false) {
  const hash = location.hash;
  if (!first && hash && hash !== '#' && !hash.startsWith('#/')) return;
  const path = hash.startsWith('#/') ? hash.slice(1) : '/';
  const all = /** @type {HTMLTemplateElement[]} */ ([...document.querySelectorAll('template[data-route]')]);
  const tpl = all.find((t) => t.dataset.route === path) ?? all.find((t) => t.dataset.route === '/');
  if (!tpl || tpl.dataset.route === shown) return;
  shown = tpl.dataset.route ?? null;
  main.replaceChildren(tpl.content.cloneNode(true));
  fitting?.();
  fitting = fitSpecimens(main);
  current(tpl.dataset.route ?? '/');
  document.title = tpl.dataset.title ?? document.title;
  window.scrollTo(0, 0);
  if (ring !== null) focusHead(ring);
}

// A code sample's Copy button: the text as it is printed, to the clipboard, announced "Copied" (kit/core/live.js). A browser that refuses the clipboard (no permission, an insecure page, a frame) is announced "Copy failed" and nothing throws. Nothing asks for the clipboard before a press.
main.addEventListener('click', async (e) => {
  const button = e.target instanceof Element ? e.target.closest('[data-part="copy"]') : null;
  const pre = button?.previousElementSibling;
  if (!button || !pre?.matches('pre[data-part="code"]')) return;
  try { await navigator.clipboard.writeText(pre.textContent ?? ''); await announce('Copied'); } catch { await announce('Copy failed: the browser did not allow the clipboard'); }
});

addEventListener('hashchange', () => route(cause()));
route(null, true);

// ---- the live geometry story (site/stories/every-length.mjs): the slider sets the text size of its scope and each read-out is the token as the browser resolves it there ----
/** @param {Element} scope @param {string} name the token's value in px, read as the browser computes it: a margin of var(name), or of the name times 1px for a unitless one */
function read(scope, name) {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden';
  scope.append(probe);
  try {
    probe.style.marginLeft = `var(${name})`;
    const a = parseFloat(getComputedStyle(probe).marginLeft);
    probe.style.marginLeft = `calc(var(${name}) * 1px)`;
    const b = parseFloat(getComputedStyle(probe).marginLeft);
    return a !== 0 ? a : b;
  } finally { probe.remove(); }
}
main.addEventListener('input', (e) => {
  const slider = /** @type {any} */ (e.target instanceof Element ? e.target.closest('ui-slider[data-live="size"]') : null);
  if (!slider) return;
  const live = slider.closest('[data-live="geometry"]');
  const scope = live?.querySelector('[data-live="scope"]');
  if (!scope) return;
  const F = Number(slider.value);
  scope.style.fontSize = `${F}px`;
  slider.closest('ui-field')?.setAttribute('help', `${F}px`);
  for (const td of main.querySelectorAll('[data-readout]')) td.textContent = String(read(scope, /** @type {string} */ (td.getAttribute('data-readout'))));
});

// ---- the Settings popover (site/index.html): theme, text size, width and the grid, stored; "Show everything" and "Tune" open the dialogs outside it ----
const KEY = 'affine-ui-site';
const root = document.documentElement;
/** @returns {{ theme?: string, size?: number, grid?: boolean, width?: number }} */
const stored = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
/** @param {object} change */
const store = (change) => { try { localStorage.setItem(KEY, JSON.stringify({ ...stored(), ...change })); } catch { /* storage refused: the setting lasts for this page */ } };
/** @param {string} name */
const el = (name) => /** @type {any} */ (document.querySelector(`[data-site="${name}"]`));
const panel = /** @type {any} */ (document.querySelector('ui-popover.site-settings'));
// Settings' fields are inline (D67), in a label column of two control heights (site.css). Where the popover is too narrow for that column and a control
// (22px text on the narrowest phones) they stack. Measured when it opens and when the window changes, as the bar's fold is: inline first, stacked only if that scrolls sideways.
const fields = panel ? [...panel.querySelectorAll('ui-field[label]')] : [];
function fit() {
  if (!panel || !panel.matches(':popover-open')) return;
  for (const f of fields) f.setAttribute('layout', 'inline');
  if (panel.scrollWidth > panel.clientWidth + 0.5) for (const f of fields) f.setAttribute('layout', 'stacked');
}
panel?.addEventListener('toggle', fit);
addEventListener('resize', fit);
/** A dialog opened from the popover: the popover closes first and focus is put on Settings, so the dialog's close hands it back there. */
const fromPanel = () => { if (panel?.open) panel.open = false; el('settings')?.focus(); };
const THEMES = ['system', 'light', 'dark'];
/** @param {unknown} v */
// "system" writes the scheme the system prefers, and follows it: a published frame's host style sets `:root { color-scheme: light }` after the site's, which would beat the
// tokens' `light dark`, while `:root[data-theme]` is more specific than the host's rule.
const dark = matchMedia('(prefers-color-scheme: dark)');
let chosen = 'system';
const theme = (v) => { chosen = THEMES.includes(String(v)) ? String(v) : 'system'; root.setAttribute('data-theme', chosen === 'system' ? (dark.matches ? 'dark' : 'light') : chosen); return chosen; };
dark.addEventListener('change', () => { if (chosen === 'system') theme('system'); });
/** @param {unknown} v @param {number} lo @param {number} hi @param {number} by */
const within = (v, lo, hi, by) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : by; };
/** @param {number} v */
// The tokens' own root size (tokens/control: 14px), read before any stored size is written: the slider's default and the size that writes no style.
const BASE = Math.round(parseFloat(getComputedStyle(root).fontSize)) || 14;
const size = (v) => { if (v === BASE) root.style.removeProperty('font-size'); else root.style.fontSize = `${v}px`; const f = el('size')?.closest('ui-field'); f?.setAttribute('help', `${v}px`); fold(); return v; };

const saved = stored();
const start = { theme: theme(saved.theme), size: size(within(saved.size, 10, 22, BASE)) };
if (el('theme')) { el('theme').value = start.theme; el('theme').addEventListener('change', () => store({ theme: theme(el('theme').value) })); }
/** @param {boolean} on */
const grid = (on) => { if (on) root.setAttribute('data-grid', ''); else root.removeAttribute('data-grid'); return on; };
grid(stored().grid === true);
if (el('grid')) { el('grid').checked = stored().grid === true; el('grid').addEventListener('change', () => store({ grid: grid(!!el('grid').checked) })); }
if (el('size')) { el('size').value = start.size; el('size').addEventListener('input', () => store({ size: size(within(el('size').value, 10, 22, BASE)) })); }

// Width (L-029): the root as wide as a named width, centred in the window, so the page's container queries (site.css: html is the container site-page) and the bar's fold see that width; Full, the default, takes it off and stores nothing.
// The widths are the select's options (site/index.html, held to WIDTHS in site/copy.mjs); a stored value that is no option is Full. A width wider than the window is as wide as the window (site.css).
/** @param {unknown} v @returns {number | undefined} */
const width = (v) => {
  const options = [...(el('width')?.querySelectorAll('ui-option') ?? [])].map((o) => o.getAttribute('value'));
  const n = v != null && v !== 'full' && options.includes(String(v)) ? Number(v) : undefined;
  if (n === undefined) { root.removeAttribute('data-width'); root.style.removeProperty('--site-width'); } else { root.setAttribute('data-width', String(n)); root.style.setProperty('--site-width', `${n}px`); }
  fold();
  return n;
};
const startWidth = width(stored().width);
if (el('width')) { el('width').value = startWidth === undefined ? 'full' : String(startWidth); el('width').addEventListener('change', () => store({ width: width(el('width').value) })); }

// "Show everything": the Home index inside a modal dialog, cloned from Home's template on the first open so one source holds the rows.
const everything = /** @type {HTMLDialogElement | null} */ (el('everything-dialog'));
el('everything')?.addEventListener('click', () => {
  if (!everything) return;
  fromPanel();
  let index = everything.querySelector('block-index');
  if (!index) {
    const home = /** @type {HTMLTemplateElement | null} */ (document.querySelector('template[data-route="/"]'));
    const source = home?.content.querySelector('block-index');
    if (!source) return;
    index = /** @type {Element} */ (source.cloneNode(true));
    // Home's table is named by its part's label, which is not in the dialog: the dialog's heading names it here.
    const table = index.querySelector('table');
    table?.setAttribute('aria-labelledby', 'site-everything-h');
    everything.insertBefore(index, everything.querySelector('[data-part="actions"]'));
  }
  // It opens empty, on every row, each time: a query left from the last visit is cleared (a write fires no `input`, so the index is told).
  const search = /** @type {any} */ (index.querySelector('[data-part="search"]'));
  if (search && search.value) { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); }
  openDialog(everything);
  search?.focus();
});
// Choosing a row: the dialog closes first (openDialog then puts focus back on Settings), then the hash moves and the router focuses the page's h1.
everything?.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href^="#/"]') : null;
  if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const hash = /** @type {string} */ (a.getAttribute('href'));
  // The page already shown has no hashchange: its h1 is focused here, as after any other pick.
  everything.addEventListener('close', () => { setTimeout(() => { if (location.hash === hash) focusHead(cause()); else location.hash = hash; }); }, { once: true });
  everything.close('go');
});

// "Tune": the built jig in an iframe, given its srcdoc on the first open so a page load does not run it.
const tune = /** @type {HTMLDialogElement | null} */ (el('tune-dialog'));
el('tune')?.addEventListener('click', () => {
  if (!tune) return;
  fromPanel();
  const frame = /** @type {HTMLIFrameElement | null} */ (tune.querySelector('iframe'));
  if (frame && !frame.srcdoc && frame.dataset.srcdoc) {
    // Focus inside the frame keeps its keys from the dialog: the jig's menu takes the first Escape and marks it handled (preventDefault), so only an Escape it leaves alone closes Tune, as it would outside the frame.
    frame.addEventListener('load', () => { try { frame.contentWindow?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && tune.open) tune.close(); }); } catch { /* not readable: the Close button remains */ } });
    frame.srcdoc = frame.dataset.srcdoc;
  }
  openDialog(tune);
});
