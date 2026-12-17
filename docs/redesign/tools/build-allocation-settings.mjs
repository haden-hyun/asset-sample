// 목표 설정 시안 빌드 → docs/redesign/assets/allocation-settings.html (규격 14-allocation-settings.md). 공용 빌드는 kit/plan.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation-settings.mjs
import { buildPlan } from "./kit/plan.mjs";
buildPlan({ tpl: "allocation-settings/settings.tpl.html", out: "allocation-settings.html", title: "목표 설정", nav: "target", scopePills: true });
