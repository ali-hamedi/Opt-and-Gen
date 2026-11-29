import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/atlas.css";
import "./styles/vivid.css";

// The mark (docs/images/logo.svg), set from code so the HTML shell loads only bundled assets.
const ICON = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' width='64' height='64'><defs><linearGradient id='b' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#1d2633'/><stop offset='1' stop-color='#111821'/></linearGradient><linearGradient id='p' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ffb347'/><stop offset='1' stop-color='#ff4f3f'/></linearGradient></defs><rect width='64' height='64' rx='15' fill='url(#b)'/><g fill='none' stroke='#8fb8d8' stroke-width='1.3'><ellipse cx='40' cy='40' rx='20' ry='13' transform='rotate(-28 40 40)' opacity='.28'/><ellipse cx='40' cy='40' rx='14' ry='9' transform='rotate(-28 40 40)' opacity='.42'/><ellipse cx='40' cy='40' rx='8.5' ry='5.4' transform='rotate(-28 40 40)' opacity='.6'/><ellipse cx='40' cy='40' rx='3.6' ry='2.3' transform='rotate(-28 40 40)' opacity='.85'/></g><path d='M11 13 C 20 16, 18 27, 27 29 S 35 38, 40 40' fill='none' stroke='url(#p)' stroke-width='3' stroke-linecap='round'/><circle cx='11' cy='13' r='3.2' fill='#ffb347'/><circle cx='27' cy='29' r='2.4' fill='#ff8a45'/><circle cx='40' cy='40' r='3.6' fill='#ff4f3f' stroke='#fff' stroke-width='1.2'/></svg>";
const link = document.createElement("link");
link.rel = "icon";
link.type = "image/svg+xml";
link.href = "data:image/svg+xml," + encodeURIComponent(ICON);
document.head.appendChild(link);

createRoot(document.getElementById("root")!).render(<App />);
