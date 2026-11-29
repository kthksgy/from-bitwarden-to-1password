// 基本のスタイルを読み込む。
import "./index.css";
import { render } from "solid-js/web";
import { Application } from "./application";

render(function () {
  return <Application />;
}, document.getElementById("root")!);
