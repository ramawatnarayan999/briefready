import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',testMatch:'visual-acceptance.spec.ts',timeout:240000,fullyParallel:false,workers:1,reporter:'dot',
 use:{baseURL:'http://127.0.0.1:5173'},
 projects:[{name:'chromium',use:{browserName:'chromium'}},{name:'firefox',use:{browserName:'firefox'}}]
});
