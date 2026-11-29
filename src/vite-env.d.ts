/// <reference types="vite/client" />

declare module "virtual:neurofold/readings" {
  export const MODE: "public" | "preview" | "fixtures";
  export const READINGS: import("./data/readings").Reading[];
  export function loadBody(id: string): Promise<string>;
}

declare module "virtual:neurofold/review-route" {
  const route: { path: string; label: string; load: () => Promise<typeof import("./routes/Review")> } | undefined;
  export default route;
}

declare module "virtual:neurofold/review" {
  export const review: import("./routes/Review").ReviewData;
  export function loadSource(id: string): Promise<string>;
}

declare module "virtual:personal-notes" {
  export interface PersonalNote {
    id:string; slug:string; title:string; words:number; collection:string; body:string; links:string[];
    drawings:{url:string;alt:string}[]; approval:{date:string;basis:string};
    target?:{type:"paper"|"concept";id:string};
    video?:{url:string;type:string;poster?:string;captions?:string};
  }
  const notes:PersonalNote[];
  export default notes;
}
