// 납입 시안 빌드 → docs/redesign/assets/allocation-contrib.html (규격 15-allocation-contrib.md). 공용 빌드는 allocation/plan-build.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation-contrib.mjs
import { buildPlan } from "./allocation/plan-build.mjs";
buildPlan({ tpl: "allocation-contrib/contrib.tpl.html", out: "allocation-contrib.html", title: "납입", nav: "contrib", scopePills: true });
