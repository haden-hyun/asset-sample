// 리밸런싱 시안 빌드 → docs/redesign/assets/allocation-rebal.html (규격 16-allocation-rebal.md). 공용 빌드는 kit/plan.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation-rebal.mjs
import { buildPlan } from "./kit/plan.mjs";
buildPlan({ tpl: "allocation-rebal/rebal.tpl.html", out: "allocation-rebal.html", title: "리밸런싱", nav: "rebal", scopePills: true });
