import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/atlas.css";
import "./styles/vivid.css";

// The mark (docs/images/logo.svg), set from code so the HTML shell loads only bundled assets.
const ICON = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' width='64' height='64'><rect width='64' height='64' rx='14' fill='#f7f5f0'/><g fill='none' stroke='#292725' stroke-linecap='round'><ellipse cx='32' cy='46' rx='26' ry='8' stroke-width='1.8' opacity='.35'/><ellipse cx='32' cy='46' rx='15' ry='4.6' stroke-width='1.8' opacity='.65'/><path d='M5 16 C 17 16, 20 46, 32 46 S 47 16, 59 16' stroke-width='3'/></g><path d='M7 16.2 C 17 17, 20.5 45, 32 46' fill='none' stroke='#e8553e' stroke-width='4' stroke-linecap='round'/><circle cx='7' cy='16.2' r='4' fill='#e8553e'/><circle cx='32' cy='46' r='4.8' fill='#e8553e'/></svg>";
const link = document.createElement("link");
link.rel = "icon";
link.type = "image/svg+xml";
link.href = "data:image/svg+xml," + encodeURIComponent(ICON);
document.head.appendChild(link);

createRoot(document.getElementById("root")!).render(<App />);
