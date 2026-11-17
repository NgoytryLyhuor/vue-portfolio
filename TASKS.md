# ORBIT Task Board — Vue Portfolio

Workflow rules:
1. **Dev:** Pick 1 task from `TODO`, implement the fix, run `npx vue-cli-service lint --no-fix` and `npm run build`, then move to `IN REVIEW`.
2. **Reviewer:** Inspect `git diff` once for the batch. If `PASS`, move to `DONE` and commit/deploy when ready.

## TODO
- [ ] **Task 2:** Remove accidental self-dependency `"portfolio-project": "file:"` from `package.json`.
- [ ] **Task 3:** Update SEO/Sitemap/Meta URLs from `ngoytrylyhuor.vercel.app` to `ngoytry-lyhuor.vercel.app` (`vue.config.js`, `public/robots.txt`, `public/index.html`, `useMetaTags.js`, `useStructuredData.js`, `BlogDetail.vue`, `ProjectView.vue`).
- [ ] **Task 4:** Optimize initial bundle size (reduce `app` entrypoint below 244 KiB by lazy-loading heavy components/routes).

## IN REVIEW

## DONE
- [x] **Task 1:** Fix all 8 ESLint & Vue template parsing errors in `PublicServices.vue`, `InstallAppBanner.vue`, and `CurrencyConverter.vue`. *(PASS: `vue-cli-service lint --no-fix` exited 0)*
