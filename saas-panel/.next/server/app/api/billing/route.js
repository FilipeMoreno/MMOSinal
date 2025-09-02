"use strict";
/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "app/api/billing/route";
exports.ids = ["app/api/billing/route"];
exports.modules = {

/***/ "@prisma/client":
/*!*********************************!*\
  !*** external "@prisma/client" ***!
  \*********************************/
/***/ ((module) => {

module.exports = require("@prisma/client");

/***/ }),

/***/ "bcrypt":
/*!*************************!*\
  !*** external "bcrypt" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("bcrypt");

/***/ }),

/***/ "./action-async-storage.external":
/*!*******************************************************************************!*\
  !*** external "next/dist/client/components/action-async-storage.external.js" ***!
  \*******************************************************************************/
/***/ ((module) => {

module.exports = require("next/dist/client/components/action-async-storage.external.js");

/***/ }),

/***/ "./request-async-storage.external":
/*!********************************************************************************!*\
  !*** external "next/dist/client/components/request-async-storage.external.js" ***!
  \********************************************************************************/
/***/ ((module) => {

module.exports = require("next/dist/client/components/request-async-storage.external.js");

/***/ }),

/***/ "./static-generation-async-storage.external":
/*!******************************************************************************************!*\
  !*** external "next/dist/client/components/static-generation-async-storage.external.js" ***!
  \******************************************************************************************/
/***/ ((module) => {

module.exports = require("next/dist/client/components/static-generation-async-storage.external.js");

/***/ }),

/***/ "next/dist/compiled/next-server/app-page.runtime.dev.js":
/*!*************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-page.runtime.dev.js" ***!
  \*************************************************************************/
/***/ ((module) => {

module.exports = require("next/dist/compiled/next-server/app-page.runtime.dev.js");

/***/ }),

/***/ "next/dist/compiled/next-server/app-route.runtime.dev.js":
/*!**************************************************************************!*\
  !*** external "next/dist/compiled/next-server/app-route.runtime.dev.js" ***!
  \**************************************************************************/
/***/ ((module) => {

module.exports = require("next/dist/compiled/next-server/app-route.runtime.dev.js");

/***/ }),

/***/ "assert":
/*!*************************!*\
  !*** external "assert" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("assert");

/***/ }),

/***/ "buffer":
/*!*************************!*\
  !*** external "buffer" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("buffer");

/***/ }),

/***/ "crypto":
/*!*************************!*\
  !*** external "crypto" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("crypto");

/***/ }),

/***/ "events":
/*!*************************!*\
  !*** external "events" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("events");

/***/ }),

/***/ "http":
/*!***********************!*\
  !*** external "http" ***!
  \***********************/
/***/ ((module) => {

module.exports = require("http");

/***/ }),

/***/ "https":
/*!************************!*\
  !*** external "https" ***!
  \************************/
/***/ ((module) => {

module.exports = require("https");

/***/ }),

/***/ "querystring":
/*!******************************!*\
  !*** external "querystring" ***!
  \******************************/
/***/ ((module) => {

module.exports = require("querystring");

/***/ }),

/***/ "url":
/*!**********************!*\
  !*** external "url" ***!
  \**********************/
/***/ ((module) => {

module.exports = require("url");

/***/ }),

/***/ "util":
/*!***********************!*\
  !*** external "util" ***!
  \***********************/
/***/ ((module) => {

module.exports = require("util");

/***/ }),

/***/ "zlib":
/*!***********************!*\
  !*** external "zlib" ***!
  \***********************/
/***/ ((module) => {

module.exports = require("zlib");

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fbilling%2Froute&page=%2Fapi%2Fbilling%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fbilling%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!":
/*!***************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fbilling%2Froute&page=%2Fapi%2Fbilling%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fbilling%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D! ***!
  \***************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   originalPathname: () => (/* binding */ originalPathname),\n/* harmony export */   patchFetch: () => (/* binding */ patchFetch),\n/* harmony export */   requestAsyncStorage: () => (/* binding */ requestAsyncStorage),\n/* harmony export */   routeModule: () => (/* binding */ routeModule),\n/* harmony export */   serverHooks: () => (/* binding */ serverHooks),\n/* harmony export */   staticGenerationAsyncStorage: () => (/* binding */ staticGenerationAsyncStorage)\n/* harmony export */ });\n/* harmony import */ var next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/dist/server/future/route-modules/app-route/module.compiled */ \"(rsc)/./node_modules/next/dist/server/future/route-modules/app-route/module.compiled.js\");\n/* harmony import */ var next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var next_dist_server_future_route_kind__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! next/dist/server/future/route-kind */ \"(rsc)/./node_modules/next/dist/server/future/route-kind.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! next/dist/server/lib/patch-fetch */ \"(rsc)/./node_modules/next/dist/server/lib/patch-fetch.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var C_workspace_MMOSinal_saas_panel_src_app_api_billing_route_ts__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ./src/app/api/billing/route.ts */ \"(rsc)/./src/app/api/billing/route.ts\");\n\n\n\n\n// We inject the nextConfigOutput here so that we can use them in the route\n// module.\nconst nextConfigOutput = \"\"\nconst routeModule = new next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__.AppRouteRouteModule({\n    definition: {\n        kind: next_dist_server_future_route_kind__WEBPACK_IMPORTED_MODULE_1__.RouteKind.APP_ROUTE,\n        page: \"/api/billing/route\",\n        pathname: \"/api/billing\",\n        filename: \"route\",\n        bundlePath: \"app/api/billing/route\"\n    },\n    resolvedPagePath: \"C:\\\\workspace\\\\MMOSinal\\\\saas-panel\\\\src\\\\app\\\\api\\\\billing\\\\route.ts\",\n    nextConfigOutput,\n    userland: C_workspace_MMOSinal_saas_panel_src_app_api_billing_route_ts__WEBPACK_IMPORTED_MODULE_3__\n});\n// Pull out the exports that we need to expose from the module. This should\n// be eliminated when we've moved the other routes to the new format. These\n// are used to hook into the route.\nconst { requestAsyncStorage, staticGenerationAsyncStorage, serverHooks } = routeModule;\nconst originalPathname = \"/api/billing/route\";\nfunction patchFetch() {\n    return (0,next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__.patchFetch)({\n        serverHooks,\n        staticGenerationAsyncStorage\n    });\n}\n\n\n//# sourceMappingURL=app-route.js.map//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9ub2RlX21vZHVsZXMvbmV4dC9kaXN0L2J1aWxkL3dlYnBhY2svbG9hZGVycy9uZXh0LWFwcC1sb2FkZXIuanM/bmFtZT1hcHAlMkZhcGklMkZiaWxsaW5nJTJGcm91dGUmcGFnZT0lMkZhcGklMkZiaWxsaW5nJTJGcm91dGUmYXBwUGF0aHM9JnBhZ2VQYXRoPXByaXZhdGUtbmV4dC1hcHAtZGlyJTJGYXBpJTJGYmlsbGluZyUyRnJvdXRlLnRzJmFwcERpcj1DJTNBJTVDd29ya3NwYWNlJTVDTU1PU2luYWwlNUNzYWFzLXBhbmVsJTVDc3JjJTVDYXBwJnBhZ2VFeHRlbnNpb25zPXRzeCZwYWdlRXh0ZW5zaW9ucz10cyZwYWdlRXh0ZW5zaW9ucz1qc3gmcGFnZUV4dGVuc2lvbnM9anMmcm9vdERpcj1DJTNBJTVDd29ya3NwYWNlJTVDTU1PU2luYWwlNUNzYWFzLXBhbmVsJmlzRGV2PXRydWUmdHNjb25maWdQYXRoPXRzY29uZmlnLmpzb24mYmFzZVBhdGg9JmFzc2V0UHJlZml4PSZuZXh0Q29uZmlnT3V0cHV0PSZwcmVmZXJyZWRSZWdpb249Jm1pZGRsZXdhcmVDb25maWc9ZTMwJTNEISIsIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBc0c7QUFDdkM7QUFDYztBQUNxQjtBQUNsRztBQUNBO0FBQ0E7QUFDQSx3QkFBd0IsZ0hBQW1CO0FBQzNDO0FBQ0EsY0FBYyx5RUFBUztBQUN2QjtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0EsWUFBWTtBQUNaLENBQUM7QUFDRDtBQUNBO0FBQ0E7QUFDQSxRQUFRLGlFQUFpRTtBQUN6RTtBQUNBO0FBQ0EsV0FBVyw0RUFBVztBQUN0QjtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ3VIOztBQUV2SCIsInNvdXJjZXMiOlsid2VicGFjazovL21tb3NpbmFsLXNhYXMtcGFuZWwvPzY3NWMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQXBwUm91dGVSb3V0ZU1vZHVsZSB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL2Z1dHVyZS9yb3V0ZS1tb2R1bGVzL2FwcC1yb3V0ZS9tb2R1bGUuY29tcGlsZWRcIjtcbmltcG9ydCB7IFJvdXRlS2luZCB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL2Z1dHVyZS9yb3V0ZS1raW5kXCI7XG5pbXBvcnQgeyBwYXRjaEZldGNoIGFzIF9wYXRjaEZldGNoIH0gZnJvbSBcIm5leHQvZGlzdC9zZXJ2ZXIvbGliL3BhdGNoLWZldGNoXCI7XG5pbXBvcnQgKiBhcyB1c2VybGFuZCBmcm9tIFwiQzpcXFxcd29ya3NwYWNlXFxcXE1NT1NpbmFsXFxcXHNhYXMtcGFuZWxcXFxcc3JjXFxcXGFwcFxcXFxhcGlcXFxcYmlsbGluZ1xcXFxyb3V0ZS50c1wiO1xuLy8gV2UgaW5qZWN0IHRoZSBuZXh0Q29uZmlnT3V0cHV0IGhlcmUgc28gdGhhdCB3ZSBjYW4gdXNlIHRoZW0gaW4gdGhlIHJvdXRlXG4vLyBtb2R1bGUuXG5jb25zdCBuZXh0Q29uZmlnT3V0cHV0ID0gXCJcIlxuY29uc3Qgcm91dGVNb2R1bGUgPSBuZXcgQXBwUm91dGVSb3V0ZU1vZHVsZSh7XG4gICAgZGVmaW5pdGlvbjoge1xuICAgICAgICBraW5kOiBSb3V0ZUtpbmQuQVBQX1JPVVRFLFxuICAgICAgICBwYWdlOiBcIi9hcGkvYmlsbGluZy9yb3V0ZVwiLFxuICAgICAgICBwYXRobmFtZTogXCIvYXBpL2JpbGxpbmdcIixcbiAgICAgICAgZmlsZW5hbWU6IFwicm91dGVcIixcbiAgICAgICAgYnVuZGxlUGF0aDogXCJhcHAvYXBpL2JpbGxpbmcvcm91dGVcIlxuICAgIH0sXG4gICAgcmVzb2x2ZWRQYWdlUGF0aDogXCJDOlxcXFx3b3Jrc3BhY2VcXFxcTU1PU2luYWxcXFxcc2Fhcy1wYW5lbFxcXFxzcmNcXFxcYXBwXFxcXGFwaVxcXFxiaWxsaW5nXFxcXHJvdXRlLnRzXCIsXG4gICAgbmV4dENvbmZpZ091dHB1dCxcbiAgICB1c2VybGFuZFxufSk7XG4vLyBQdWxsIG91dCB0aGUgZXhwb3J0cyB0aGF0IHdlIG5lZWQgdG8gZXhwb3NlIGZyb20gdGhlIG1vZHVsZS4gVGhpcyBzaG91bGRcbi8vIGJlIGVsaW1pbmF0ZWQgd2hlbiB3ZSd2ZSBtb3ZlZCB0aGUgb3RoZXIgcm91dGVzIHRvIHRoZSBuZXcgZm9ybWF0LiBUaGVzZVxuLy8gYXJlIHVzZWQgdG8gaG9vayBpbnRvIHRoZSByb3V0ZS5cbmNvbnN0IHsgcmVxdWVzdEFzeW5jU3RvcmFnZSwgc3RhdGljR2VuZXJhdGlvbkFzeW5jU3RvcmFnZSwgc2VydmVySG9va3MgfSA9IHJvdXRlTW9kdWxlO1xuY29uc3Qgb3JpZ2luYWxQYXRobmFtZSA9IFwiL2FwaS9iaWxsaW5nL3JvdXRlXCI7XG5mdW5jdGlvbiBwYXRjaEZldGNoKCkge1xuICAgIHJldHVybiBfcGF0Y2hGZXRjaCh7XG4gICAgICAgIHNlcnZlckhvb2tzLFxuICAgICAgICBzdGF0aWNHZW5lcmF0aW9uQXN5bmNTdG9yYWdlXG4gICAgfSk7XG59XG5leHBvcnQgeyByb3V0ZU1vZHVsZSwgcmVxdWVzdEFzeW5jU3RvcmFnZSwgc3RhdGljR2VuZXJhdGlvbkFzeW5jU3RvcmFnZSwgc2VydmVySG9va3MsIG9yaWdpbmFsUGF0aG5hbWUsIHBhdGNoRmV0Y2gsICB9O1xuXG4vLyMgc291cmNlTWFwcGluZ1VSTD1hcHAtcm91dGUuanMubWFwIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fbilling%2Froute&page=%2Fapi%2Fbilling%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fbilling%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!\n");

/***/ }),

/***/ "(rsc)/./src/app/api/billing/route.ts":
/*!**************************************!*\
  !*** ./src/app/api/billing/route.ts ***!
  \**************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   GET: () => (/* binding */ GET)\n/* harmony export */ });\n/* harmony import */ var next_server__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/server */ \"(rsc)/./node_modules/next/dist/api/server.js\");\n/* harmony import */ var next_auth__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! next-auth */ \"(rsc)/./node_modules/next-auth/index.js\");\n/* harmony import */ var next_auth__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(next_auth__WEBPACK_IMPORTED_MODULE_1__);\n/* harmony import */ var _lib_auth__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! @/lib/auth */ \"(rsc)/./src/lib/auth.ts\");\n/* harmony import */ var _lib_prisma__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! @/lib/prisma */ \"(rsc)/./src/lib/prisma.ts\");\n\n\n\n\nasync function GET(request) {\n    try {\n        const session = await (0,next_auth__WEBPACK_IMPORTED_MODULE_1__.getServerSession)(_lib_auth__WEBPACK_IMPORTED_MODULE_2__.authOptions);\n        if (!session?.user?.id) {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Unauthorized\"\n            }, {\n                status: 401\n            });\n        }\n        // Get user's licenses\n        const licenses = await _lib_prisma__WEBPACK_IMPORTED_MODULE_3__.prisma.license.findMany({\n            where: {\n                userId: session.user.id\n            },\n            include: {\n                activations: true,\n                school: true\n            }\n        });\n        // Get user's storage usage\n        const storageStats = await _lib_prisma__WEBPACK_IMPORTED_MODULE_3__.prisma.cloudBackup.aggregate({\n            where: {\n                userId: session.user.id\n            },\n            _sum: {\n                fileSize: true\n            },\n            _count: true\n        });\n        // Calculate billing info based on licenses\n        const activeLicense = licenses.find((l)=>l.status === \"ACTIVE\");\n        const billingData = {\n            subscription: {\n                plan: activeLicense?.type || \"FREE\",\n                status: activeLicense ? \"active\" : \"inactive\",\n                validUntil: activeLicense?.validUntil || null,\n                price: getPlanPrice(activeLicense?.type || \"FREE\"),\n                currency: \"BRL\",\n                interval: \"month\",\n                features: activeLicense?.features || {}\n            },\n            usage: {\n                licenses: {\n                    used: licenses.length,\n                    included: activeLicense?.maxDevices || 1,\n                    activations: licenses.reduce((sum, l)=>sum + l.activations.length, 0)\n                },\n                storage: {\n                    used: Number(storageStats._sum.fileSize || 0) / (1024 * 1024 * 1024),\n                    included: getStorageLimit(activeLicense?.type || \"FREE\"),\n                    backups: storageStats._count || 0\n                }\n            },\n            invoices: [\n                // Mock invoices - in a real app, these would come from Stripe or payment provider\n                {\n                    id: \"inv_001\",\n                    date: new Date().toISOString(),\n                    amount: getPlanPrice(activeLicense?.type || \"FREE\"),\n                    status: \"paid\",\n                    period: {\n                        start: activeLicense?.createdAt || new Date(),\n                        end: activeLicense?.validUntil || new Date()\n                    }\n                }\n            ]\n        };\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json(billingData);\n    } catch (error) {\n        console.error(\"Get billing error:\", error);\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            error: \"Internal server error\"\n        }, {\n            status: 500\n        });\n    }\n}\nfunction getPlanPrice(plan) {\n    switch(plan){\n        case \"BASIC\":\n            return 49.90;\n        case \"PREMIUM\":\n            return 99.90;\n        case \"ENTERPRISE\":\n            return 199.90;\n        default:\n            return 0;\n    }\n}\nfunction getStorageLimit(plan) {\n    switch(plan){\n        case \"BASIC\":\n            return 5 // GB\n            ;\n        case \"PREMIUM\":\n            return 20 // GB\n            ;\n        case \"ENTERPRISE\":\n            return 100 // GB\n            ;\n        default:\n            return 1 // GB\n            ;\n    }\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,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SztZQUNILE9BQU8sRUFBRSxLQUFLOztRQUNoQixLQUFLO1lBQ0gsT0FBTyxHQUFHLEtBQUs7O1FBQ2pCLEtBQUs7WUFDSCxPQUFPLElBQUksS0FBSzs7UUFDbEI7WUFDRSxPQUFPLEVBQUUsS0FBSzs7SUFDbEI7QUFDRiIsInNvdXJjZXMiOlsid2VicGFjazovL21tb3NpbmFsLXNhYXMtcGFuZWwvLi9zcmMvYXBwL2FwaS9iaWxsaW5nL3JvdXRlLnRzPzA1ODAiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgTmV4dFJlcXVlc3QsIE5leHRSZXNwb25zZSB9IGZyb20gJ25leHQvc2VydmVyJ1xuaW1wb3J0IHsgZ2V0U2VydmVyU2Vzc2lvbiB9IGZyb20gJ25leHQtYXV0aCdcbmltcG9ydCB7IGF1dGhPcHRpb25zIH0gZnJvbSAnQC9saWIvYXV0aCdcbmltcG9ydCB7IHByaXNtYSB9IGZyb20gJ0AvbGliL3ByaXNtYSdcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIEdFVChyZXF1ZXN0OiBOZXh0UmVxdWVzdCkge1xuICB0cnkge1xuICAgIGNvbnN0IHNlc3Npb24gPSBhd2FpdCBnZXRTZXJ2ZXJTZXNzaW9uKGF1dGhPcHRpb25zKVxuICAgIFxuICAgIGlmICghc2Vzc2lvbj8udXNlcj8uaWQpIHtcbiAgICAgIHJldHVybiBOZXh0UmVzcG9uc2UuanNvbih7IGVycm9yOiAnVW5hdXRob3JpemVkJyB9LCB7IHN0YXR1czogNDAxIH0pXG4gICAgfVxuXG4gICAgLy8gR2V0IHVzZXIncyBsaWNlbnNlc1xuICAgIGNvbnN0IGxpY2Vuc2VzID0gYXdhaXQgcHJpc21hLmxpY2Vuc2UuZmluZE1hbnkoe1xuICAgICAgd2hlcmU6IHsgdXNlcklkOiBzZXNzaW9uLnVzZXIuaWQgfSxcbiAgICAgIGluY2x1ZGU6IHtcbiAgICAgICAgYWN0aXZhdGlvbnM6IHRydWUsXG4gICAgICAgIHNjaG9vbDogdHJ1ZVxuICAgICAgfVxuICAgIH0pXG5cbiAgICAvLyBHZXQgdXNlcidzIHN0b3JhZ2UgdXNhZ2VcbiAgICBjb25zdCBzdG9yYWdlU3RhdHMgPSBhd2FpdCBwcmlzbWEuY2xvdWRCYWNrdXAuYWdncmVnYXRlKHtcbiAgICAgIHdoZXJlOiB7IHVzZXJJZDogc2Vzc2lvbi51c2VyLmlkIH0sXG4gICAgICBfc3VtOiB7IGZpbGVTaXplOiB0cnVlIH0sXG4gICAgICBfY291bnQ6IHRydWVcbiAgICB9KVxuXG4gICAgLy8gQ2FsY3VsYXRlIGJpbGxpbmcgaW5mbyBiYXNlZCBvbiBsaWNlbnNlc1xuICAgIGNvbnN0IGFjdGl2ZUxpY2Vuc2UgPSBsaWNlbnNlcy5maW5kKGwgPT4gbC5zdGF0dXMgPT09ICdBQ1RJVkUnKVxuICAgIFxuICAgIGNvbnN0IGJpbGxpbmdEYXRhID0ge1xuICAgICAgc3Vic2NyaXB0aW9uOiB7XG4gICAgICAgIHBsYW46IGFjdGl2ZUxpY2Vuc2U/LnR5cGUgfHwgJ0ZSRUUnLFxuICAgICAgICBzdGF0dXM6IGFjdGl2ZUxpY2Vuc2UgPyAnYWN0aXZlJyA6ICdpbmFjdGl2ZScsXG4gICAgICAgIHZhbGlkVW50aWw6IGFjdGl2ZUxpY2Vuc2U/LnZhbGlkVW50aWwgfHwgbnVsbCxcbiAgICAgICAgcHJpY2U6IGdldFBsYW5QcmljZShhY3RpdmVMaWNlbnNlPy50eXBlIHx8ICdGUkVFJyksXG4gICAgICAgIGN1cnJlbmN5OiAnQlJMJyxcbiAgICAgICAgaW50ZXJ2YWw6ICdtb250aCcsXG4gICAgICAgIGZlYXR1cmVzOiBhY3RpdmVMaWNlbnNlPy5mZWF0dXJlcyB8fCB7fVxuICAgICAgfSxcbiAgICAgIHVzYWdlOiB7XG4gICAgICAgIGxpY2Vuc2VzOiB7XG4gICAgICAgICAgdXNlZDogbGljZW5zZXMubGVuZ3RoLFxuICAgICAgICAgIGluY2x1ZGVkOiBhY3RpdmVMaWNlbnNlPy5tYXhEZXZpY2VzIHx8IDEsXG4gICAgICAgICAgYWN0aXZhdGlvbnM6IGxpY2Vuc2VzLnJlZHVjZSgoc3VtLCBsKSA9PiBzdW0gKyBsLmFjdGl2YXRpb25zLmxlbmd0aCwgMClcbiAgICAgICAgfSxcbiAgICAgICAgc3RvcmFnZToge1xuICAgICAgICAgIHVzZWQ6IE51bWJlcihzdG9yYWdlU3RhdHMuX3N1bS5maWxlU2l6ZSB8fCAwKSAvICgxMDI0ICogMTAyNCAqIDEwMjQpLCAvLyBDb252ZXJ0IHRvIEdCXG4gICAgICAgICAgaW5jbHVkZWQ6IGdldFN0b3JhZ2VMaW1pdChhY3RpdmVMaWNlbnNlPy50eXBlIHx8ICdGUkVFJyksXG4gICAgICAgICAgYmFja3Vwczogc3RvcmFnZVN0YXRzLl9jb3VudCB8fCAwXG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBpbnZvaWNlczogW1xuICAgICAgICAvLyBNb2NrIGludm9pY2VzIC0gaW4gYSByZWFsIGFwcCwgdGhlc2Ugd291bGQgY29tZSBmcm9tIFN0cmlwZSBvciBwYXltZW50IHByb3ZpZGVyXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ2ludl8wMDEnLFxuICAgICAgICAgIGRhdGU6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSxcbiAgICAgICAgICBhbW91bnQ6IGdldFBsYW5QcmljZShhY3RpdmVMaWNlbnNlPy50eXBlIHx8ICdGUkVFJyksXG4gICAgICAgICAgc3RhdHVzOiAncGFpZCcsXG4gICAgICAgICAgcGVyaW9kOiB7XG4gICAgICAgICAgICBzdGFydDogYWN0aXZlTGljZW5zZT8uY3JlYXRlZEF0IHx8IG5ldyBEYXRlKCksXG4gICAgICAgICAgICBlbmQ6IGFjdGl2ZUxpY2Vuc2U/LnZhbGlkVW50aWwgfHwgbmV3IERhdGUoKVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgXVxuICAgIH1cblxuICAgIHJldHVybiBOZXh0UmVzcG9uc2UuanNvbihiaWxsaW5nRGF0YSlcbiAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICBjb25zb2xlLmVycm9yKCdHZXQgYmlsbGluZyBlcnJvcjonLCBlcnJvcilcbiAgICByZXR1cm4gTmV4dFJlc3BvbnNlLmpzb24oXG4gICAgICB7IGVycm9yOiAnSW50ZXJuYWwgc2VydmVyIGVycm9yJyB9LFxuICAgICAgeyBzdGF0dXM6IDUwMCB9XG4gICAgKVxuICB9XG59XG5cbmZ1bmN0aW9uIGdldFBsYW5QcmljZShwbGFuOiBzdHJpbmcpOiBudW1iZXIge1xuICBzd2l0Y2ggKHBsYW4pIHtcbiAgICBjYXNlICdCQVNJQyc6XG4gICAgICByZXR1cm4gNDkuOTBcbiAgICBjYXNlICdQUkVNSVVNJzpcbiAgICAgIHJldHVybiA5OS45MFxuICAgIGNhc2UgJ0VOVEVSUFJJU0UnOlxuICAgICAgcmV0dXJuIDE5OS45MFxuICAgIGRlZmF1bHQ6XG4gICAgICByZXR1cm4gMFxuICB9XG59XG5cbmZ1bmN0aW9uIGdldFN0b3JhZ2VMaW1pdChwbGFuOiBzdHJpbmcpOiBudW1iZXIge1xuICBzd2l0Y2ggKHBsYW4pIHtcbiAgICBjYXNlICdCQVNJQyc6XG4gICAgICByZXR1cm4gNSAvLyBHQlxuICAgIGNhc2UgJ1BSRU1JVU0nOlxuICAgICAgcmV0dXJuIDIwIC8vIEdCXG4gICAgY2FzZSAnRU5URVJQUklTRSc6XG4gICAgICByZXR1cm4gMTAwIC8vIEdCXG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAxIC8vIEdCXG4gIH1cbn0iXSwibmFtZXMiOlsiTmV4dFJlc3BvbnNlIiwiZ2V0U2VydmVyU2Vzc2lvbiIsImF1dGhPcHRpb25zIiwicHJpc21hIiwiR0VUIiwicmVxdWVzdCIsInNlc3Npb24iLCJ1c2VyIiwiaWQiLCJqc29uIiwiZXJyb3IiLCJzdGF0dXMiLCJsaWNlbnNlcyIsImxpY2Vuc2UiLCJmaW5kTWFueSIsIndoZXJlIiwidXNlcklkIiwiaW5jbHVkZSIsImFjdGl2YXRpb25zIiwic2Nob29sIiwic3RvcmFnZVN0YXRzIiwiY2xvdWRCYWNrdXAiLCJhZ2dyZWdhdGUiLCJfc3VtIiwiZmlsZVNpemUiLCJfY291bnQiLCJhY3RpdmVMaWNlbnNlIiwiZmluZCIsImwiLCJiaWxsaW5nRGF0YSIsInN1YnNjcmlwdGlvbiIsInBsYW4iLCJ0eXBlIiwidmFsaWRVbnRpbCIsInByaWNlIiwiZ2V0UGxhblByaWNlIiwiY3VycmVuY3kiLCJpbnRlcnZhbCIsImZlYXR1cmVzIiwidXNhZ2UiLCJ1c2VkIiwibGVuZ3RoIiwiaW5jbHVkZWQiLCJtYXhEZXZpY2VzIiwicmVkdWNlIiwic3VtIiwic3RvcmFnZSIsIk51bWJlciIsImdldFN0b3JhZ2VMaW1pdCIsImJhY2t1cHMiLCJpbnZvaWNlcyIsImRhdGUiLCJEYXRlIiwidG9JU09TdHJpbmciLCJhbW91bnQiLCJwZXJpb2QiLCJzdGFydCIsImNyZWF0ZWRBdCIsImVuZCIsImNvbnNvbGUiXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./src/app/api/billing/route.ts\n");

/***/ }),

/***/ "(rsc)/./src/lib/auth.ts":
/*!*************************!*\
  !*** ./src/lib/auth.ts ***!
  \*************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   authOptions: () => (/* binding */ authOptions)\n/* harmony export */ });\n/* harmony import */ var next_auth_providers_credentials__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next-auth/providers/credentials */ \"(rsc)/./node_modules/next-auth/providers/credentials.js\");\n/* harmony import */ var bcrypt__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! bcrypt */ \"bcrypt\");\n/* harmony import */ var bcrypt__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(bcrypt__WEBPACK_IMPORTED_MODULE_1__);\n/* harmony import */ var _lib_prisma__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! @/lib/prisma */ \"(rsc)/./src/lib/prisma.ts\");\n\n\n\nconst authOptions = {\n    providers: [\n        (0,next_auth_providers_credentials__WEBPACK_IMPORTED_MODULE_0__[\"default\"])({\n            name: \"credentials\",\n            credentials: {\n                email: {\n                    label: \"Email\",\n                    type: \"email\"\n                },\n                password: {\n                    label: \"Password\",\n                    type: \"password\"\n                }\n            },\n            async authorize (credentials) {\n                if (!credentials?.email || !credentials?.password) {\n                    return null;\n                }\n                const user = await _lib_prisma__WEBPACK_IMPORTED_MODULE_2__.prisma.user.findUnique({\n                    where: {\n                        email: credentials.email\n                    }\n                });\n                if (!user) {\n                    return null;\n                }\n                const isPasswordValid = await bcrypt__WEBPACK_IMPORTED_MODULE_1___default().compare(credentials.password, user.password);\n                if (!isPasswordValid) {\n                    return null;\n                }\n                return {\n                    id: user.id,\n                    email: user.email,\n                    name: user.name,\n                    role: user.role\n                };\n            }\n        })\n    ],\n    session: {\n        strategy: \"jwt\"\n    },\n    callbacks: {\n        async jwt ({ token, user }) {\n            if (user) {\n                token.role = user.role;\n            }\n            return token;\n        },\n        async session ({ session, token }) {\n            if (session.user) {\n                session.user.id = token.sub;\n                session.user.role = token.role;\n            }\n            return session;\n        }\n    },\n    pages: {\n        signIn: \"/auth/login\",\n        error: \"/auth/login\"\n    },\n    secret: \"mmoSinalPicamané\"\n};\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9zcmMvbGliL2F1dGgudHMiLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7QUFDaUU7QUFDdEM7QUFDVTtBQUU5QixNQUFNRyxjQUErQjtJQUMxQ0MsV0FBVztRQUNUSiwyRUFBbUJBLENBQUM7WUFDbEJLLE1BQU07WUFDTkMsYUFBYTtnQkFDWEMsT0FBTztvQkFBRUMsT0FBTztvQkFBU0MsTUFBTTtnQkFBUTtnQkFDdkNDLFVBQVU7b0JBQUVGLE9BQU87b0JBQVlDLE1BQU07Z0JBQVc7WUFDbEQ7WUFDQSxNQUFNRSxXQUFVTCxXQUFXO2dCQUN6QixJQUFJLENBQUNBLGFBQWFDLFNBQVMsQ0FBQ0QsYUFBYUksVUFBVTtvQkFDakQsT0FBTztnQkFDVDtnQkFFQSxNQUFNRSxPQUFPLE1BQU1WLCtDQUFNQSxDQUFDVSxJQUFJLENBQUNDLFVBQVUsQ0FBQztvQkFDeENDLE9BQU87d0JBQ0xQLE9BQU9ELFlBQVlDLEtBQUs7b0JBQzFCO2dCQUNGO2dCQUVBLElBQUksQ0FBQ0ssTUFBTTtvQkFDVCxPQUFPO2dCQUNUO2dCQUVBLE1BQU1HLGtCQUFrQixNQUFNZCxxREFBYyxDQUMxQ0ssWUFBWUksUUFBUSxFQUNwQkUsS0FBS0YsUUFBUTtnQkFHZixJQUFJLENBQUNLLGlCQUFpQjtvQkFDcEIsT0FBTztnQkFDVDtnQkFFQSxPQUFPO29CQUNMRSxJQUFJTCxLQUFLSyxFQUFFO29CQUNYVixPQUFPSyxLQUFLTCxLQUFLO29CQUNqQkYsTUFBTU8sS0FBS1AsSUFBSTtvQkFDZmEsTUFBTU4sS0FBS00sSUFBSTtnQkFDakI7WUFDRjtRQUNGO0tBQ0Q7SUFDREMsU0FBUztRQUNQQyxVQUFVO0lBQ1o7SUFDQUMsV0FBVztRQUNULE1BQU1DLEtBQUksRUFBRUMsS0FBSyxFQUFFWCxJQUFJLEVBQUU7WUFDdkIsSUFBSUEsTUFBTTtnQkFDUlcsTUFBTUwsSUFBSSxHQUFHTixLQUFLTSxJQUFJO1lBQ3hCO1lBQ0EsT0FBT0s7UUFDVDtRQUNBLE1BQU1KLFNBQVEsRUFBRUEsT0FBTyxFQUFFSSxLQUFLLEVBQUU7WUFDOUIsSUFBSUosUUFBUVAsSUFBSSxFQUFFO2dCQUNoQk8sUUFBUVAsSUFBSSxDQUFDSyxFQUFFLEdBQUdNLE1BQU1DLEdBQUc7Z0JBQzNCTCxRQUFRUCxJQUFJLENBQUNNLElBQUksR0FBR0ssTUFBTUwsSUFBSTtZQUNoQztZQUNBLE9BQU9DO1FBQ1Q7SUFDRjtJQUNBTSxPQUFPO1FBQ0xDLFFBQVE7UUFDUkMsT0FBTztJQUNUO0lBQ0FDLFFBQVFDLGtCQUEyQjtBQUNyQyxFQUFDIiwic291cmNlcyI6WyJ3ZWJwYWNrOi8vbW1vc2luYWwtc2Fhcy1wYW5lbC8uL3NyYy9saWIvYXV0aC50cz82NjkyIl0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB7IE5leHRBdXRoT3B0aW9ucyB9IGZyb20gJ25leHQtYXV0aCdcbmltcG9ydCBDcmVkZW50aWFsc1Byb3ZpZGVyIGZyb20gJ25leHQtYXV0aC9wcm92aWRlcnMvY3JlZGVudGlhbHMnXG5pbXBvcnQgYmNyeXB0IGZyb20gJ2JjcnlwdCdcbmltcG9ydCB7IHByaXNtYSB9IGZyb20gJ0AvbGliL3ByaXNtYSdcblxuZXhwb3J0IGNvbnN0IGF1dGhPcHRpb25zOiBOZXh0QXV0aE9wdGlvbnMgPSB7XG4gIHByb3ZpZGVyczogW1xuICAgIENyZWRlbnRpYWxzUHJvdmlkZXIoe1xuICAgICAgbmFtZTogJ2NyZWRlbnRpYWxzJyxcbiAgICAgIGNyZWRlbnRpYWxzOiB7XG4gICAgICAgIGVtYWlsOiB7IGxhYmVsOiAnRW1haWwnLCB0eXBlOiAnZW1haWwnIH0sXG4gICAgICAgIHBhc3N3b3JkOiB7IGxhYmVsOiAnUGFzc3dvcmQnLCB0eXBlOiAncGFzc3dvcmQnIH1cbiAgICAgIH0sXG4gICAgICBhc3luYyBhdXRob3JpemUoY3JlZGVudGlhbHMpIHtcbiAgICAgICAgaWYgKCFjcmVkZW50aWFscz8uZW1haWwgfHwgIWNyZWRlbnRpYWxzPy5wYXNzd29yZCkge1xuICAgICAgICAgIHJldHVybiBudWxsXG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCB1c2VyID0gYXdhaXQgcHJpc21hLnVzZXIuZmluZFVuaXF1ZSh7XG4gICAgICAgICAgd2hlcmU6IHtcbiAgICAgICAgICAgIGVtYWlsOiBjcmVkZW50aWFscy5lbWFpbFxuICAgICAgICAgIH1cbiAgICAgICAgfSlcblxuICAgICAgICBpZiAoIXVzZXIpIHtcbiAgICAgICAgICByZXR1cm4gbnVsbFxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgaXNQYXNzd29yZFZhbGlkID0gYXdhaXQgYmNyeXB0LmNvbXBhcmUoXG4gICAgICAgICAgY3JlZGVudGlhbHMucGFzc3dvcmQsXG4gICAgICAgICAgdXNlci5wYXNzd29yZFxuICAgICAgICApXG5cbiAgICAgICAgaWYgKCFpc1Bhc3N3b3JkVmFsaWQpIHtcbiAgICAgICAgICByZXR1cm4gbnVsbFxuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpZDogdXNlci5pZCxcbiAgICAgICAgICBlbWFpbDogdXNlci5lbWFpbCxcbiAgICAgICAgICBuYW1lOiB1c2VyLm5hbWUsXG4gICAgICAgICAgcm9sZTogdXNlci5yb2xlXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KVxuICBdLFxuICBzZXNzaW9uOiB7XG4gICAgc3RyYXRlZ3k6ICdqd3QnXG4gIH0sXG4gIGNhbGxiYWNrczoge1xuICAgIGFzeW5jIGp3dCh7IHRva2VuLCB1c2VyIH0pIHtcbiAgICAgIGlmICh1c2VyKSB7XG4gICAgICAgIHRva2VuLnJvbGUgPSB1c2VyLnJvbGVcbiAgICAgIH1cbiAgICAgIHJldHVybiB0b2tlblxuICAgIH0sXG4gICAgYXN5bmMgc2Vzc2lvbih7IHNlc3Npb24sIHRva2VuIH0pIHtcbiAgICAgIGlmIChzZXNzaW9uLnVzZXIpIHtcbiAgICAgICAgc2Vzc2lvbi51c2VyLmlkID0gdG9rZW4uc3ViIVxuICAgICAgICBzZXNzaW9uLnVzZXIucm9sZSA9IHRva2VuLnJvbGUgYXMgc3RyaW5nXG4gICAgICB9XG4gICAgICByZXR1cm4gc2Vzc2lvblxuICAgIH1cbiAgfSxcbiAgcGFnZXM6IHtcbiAgICBzaWduSW46ICcvYXV0aC9sb2dpbicsXG4gICAgZXJyb3I6ICcvYXV0aC9sb2dpbidcbiAgfSxcbiAgc2VjcmV0OiBwcm9jZXNzLmVudi5ORVhUQVVUSF9TRUNSRVRcbn0iXSwibmFtZXMiOlsiQ3JlZGVudGlhbHNQcm92aWRlciIsImJjcnlwdCIsInByaXNtYSIsImF1dGhPcHRpb25zIiwicHJvdmlkZXJzIiwibmFtZSIsImNyZWRlbnRpYWxzIiwiZW1haWwiLCJsYWJlbCIsInR5cGUiLCJwYXNzd29yZCIsImF1dGhvcml6ZSIsInVzZXIiLCJmaW5kVW5pcXVlIiwid2hlcmUiLCJpc1Bhc3N3b3JkVmFsaWQiLCJjb21wYXJlIiwiaWQiLCJyb2xlIiwic2Vzc2lvbiIsInN0cmF0ZWd5IiwiY2FsbGJhY2tzIiwiand0IiwidG9rZW4iLCJzdWIiLCJwYWdlcyIsInNpZ25JbiIsImVycm9yIiwic2VjcmV0IiwicHJvY2VzcyIsImVudiIsIk5FWFRBVVRIX1NFQ1JFVCJdLCJzb3VyY2VSb290IjoiIn0=\n//# sourceURL=webpack-internal:///(rsc)/./src/lib/auth.ts\n");

/***/ }),

/***/ "(rsc)/./src/lib/prisma.ts":
/*!***************************!*\
  !*** ./src/lib/prisma.ts ***!
  \***************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   prisma: () => (/* binding */ prisma)\n/* harmony export */ });\n/* harmony import */ var _prisma_client__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! @prisma/client */ \"@prisma/client\");\n/* harmony import */ var _prisma_client__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(_prisma_client__WEBPACK_IMPORTED_MODULE_0__);\n\nconst globalForPrisma = globalThis;\nconst prisma = globalForPrisma.prisma ?? new _prisma_client__WEBPACK_IMPORTED_MODULE_0__.PrismaClient({\n    log:  true ? [\n        \"query\"\n    ] : 0\n});\nif (true) globalForPrisma.prisma = prisma;\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9zcmMvbGliL3ByaXNtYS50cyIsIm1hcHBpbmdzIjoiOzs7Ozs7QUFBNkM7QUFFN0MsTUFBTUMsa0JBQWtCQztBQUlqQixNQUFNQyxTQUNYRixnQkFBZ0JFLE1BQU0sSUFDdEIsSUFBSUgsd0RBQVlBLENBQUM7SUFDZkksS0FBS0MsS0FBeUIsR0FBZ0I7UUFBQztLQUFRLEdBQUcsQ0FBRTtBQUM5RCxHQUFFO0FBRUosSUFBSUEsSUFBeUIsRUFBY0osZ0JBQWdCRSxNQUFNLEdBQUdBIiwic291cmNlcyI6WyJ3ZWJwYWNrOi8vbW1vc2luYWwtc2Fhcy1wYW5lbC8uL3NyYy9saWIvcHJpc21hLnRzPzAxZDciXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgUHJpc21hQ2xpZW50IH0gZnJvbSAnQHByaXNtYS9jbGllbnQnXG5cbmNvbnN0IGdsb2JhbEZvclByaXNtYSA9IGdsb2JhbFRoaXMgYXMgdW5rbm93biBhcyB7XG4gIHByaXNtYTogUHJpc21hQ2xpZW50IHwgdW5kZWZpbmVkXG59XG5cbmV4cG9ydCBjb25zdCBwcmlzbWEgPVxuICBnbG9iYWxGb3JQcmlzbWEucHJpc21hID8/XG4gIG5ldyBQcmlzbWFDbGllbnQoe1xuICAgIGxvZzogcHJvY2Vzcy5lbnYuTk9ERV9FTlYgPT09ICdkZXZlbG9wbWVudCcgPyBbJ3F1ZXJ5J10gOiBbXSxcbiAgfSlcblxuaWYgKHByb2Nlc3MuZW52Lk5PREVfRU5WICE9PSAncHJvZHVjdGlvbicpIGdsb2JhbEZvclByaXNtYS5wcmlzbWEgPSBwcmlzbWEiXSwibmFtZXMiOlsiUHJpc21hQ2xpZW50IiwiZ2xvYmFsRm9yUHJpc21hIiwiZ2xvYmFsVGhpcyIsInByaXNtYSIsImxvZyIsInByb2Nlc3MiXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./src/lib/prisma.ts\n");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("../../../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/next-auth","vendor-chunks/@babel","vendor-chunks/jose","vendor-chunks/openid-client","vendor-chunks/oauth","vendor-chunks/object-hash","vendor-chunks/preact","vendor-chunks/yallist","vendor-chunks/preact-render-to-string","vendor-chunks/lru-cache","vendor-chunks/cookie","vendor-chunks/@panva","vendor-chunks/oidc-token-hash"], () => (__webpack_exec__("(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fbilling%2Froute&page=%2Fapi%2Fbilling%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fbilling%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!")));
module.exports = __webpack_exports__;

})();