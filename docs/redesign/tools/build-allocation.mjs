// 목표 대비 시안 빌드 → docs/redesign/assets/allocation.html (규격 13-allocation.md). 공용 빌드는 allocation/plan-build.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation.mjs
import { buildPlan } from "./allocation/plan-build.mjs";
buildPlan({ tpl: "allocation/allocation.tpl.html", out: "allocation.html", title: "목표 대비", nav: "alloc", scopePills: false });
