import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Mascot from "./Mascot.jsx";

/** Standalone SVG: no fonts, JavaScript, remote assets, or application styles needed. */
export function makeSvg(recipe, state = "idle") {
  return renderToStaticMarkup(
    <Mascot recipe={recipe} state={state} live={false} id="idem-export" />,
  ).replace("<svg ", '<svg width="1024" height="1024" ');
}
