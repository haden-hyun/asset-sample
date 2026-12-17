// 목표 · 보기 시안 빌드 → docs/redesign/assets/allocation.html (규격 13-allocation.md §1~§9). 공용 빌드는 kit/plan.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation.mjs
import { buildPlan } from "./kit/plan.mjs";
buildPlan({ tpl: "allocation/allocation.tpl.html", out: "allocation.html", title: "목표", nav: "target", scopePills: false });
