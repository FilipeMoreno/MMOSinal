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
exports.id = "app/api/cloud-backups/[id]/download/route";
exports.ids = ["app/api/cloud-backups/[id]/download/route"];
exports.modules = {

/***/ "@aws-sdk/client-s3":
/*!*************************************!*\
  !*** external "@aws-sdk/client-s3" ***!
  \*************************************/
/***/ ((module) => {

module.exports = require("@aws-sdk/client-s3");

/***/ }),

/***/ "@prisma/client":
/*!*********************************!*\
  !*** external "@prisma/client" ***!
  \*********************************/
/***/ ((module) => {

module.exports = require("@prisma/client");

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

/***/ "fs":
/*!*********************!*\
  !*** external "fs" ***!
  \*********************/
/***/ ((module) => {

module.exports = require("fs");

/***/ }),

/***/ "http":
/*!***********************!*\
  !*** external "http" ***!
  \***********************/
/***/ ((module) => {

module.exports = require("http");

/***/ }),

/***/ "http2":
/*!************************!*\
  !*** external "http2" ***!
  \************************/
/***/ ((module) => {

module.exports = require("http2");

/***/ }),

/***/ "https":
/*!************************!*\
  !*** external "https" ***!
  \************************/
/***/ ((module) => {

module.exports = require("https");

/***/ }),

/***/ "os":
/*!*********************!*\
  !*** external "os" ***!
  \*********************/
/***/ ((module) => {

module.exports = require("os");

/***/ }),

/***/ "path":
/*!***********************!*\
  !*** external "path" ***!
  \***********************/
/***/ ((module) => {

module.exports = require("path");

/***/ }),

/***/ "stream":
/*!*************************!*\
  !*** external "stream" ***!
  \*************************/
/***/ ((module) => {

module.exports = require("stream");

/***/ }),

/***/ "node:stream":
/*!******************************!*\
  !*** external "node:stream" ***!
  \******************************/
/***/ ((module) => {

module.exports = require("node:stream");

/***/ }),

/***/ "(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&page=%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!":
/*!***************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************!*\
  !*** ./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&page=%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D! ***!
  \***************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   originalPathname: () => (/* binding */ originalPathname),\n/* harmony export */   patchFetch: () => (/* binding */ patchFetch),\n/* harmony export */   requestAsyncStorage: () => (/* binding */ requestAsyncStorage),\n/* harmony export */   routeModule: () => (/* binding */ routeModule),\n/* harmony export */   serverHooks: () => (/* binding */ serverHooks),\n/* harmony export */   staticGenerationAsyncStorage: () => (/* binding */ staticGenerationAsyncStorage)\n/* harmony export */ });\n/* harmony import */ var next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/dist/server/future/route-modules/app-route/module.compiled */ \"(rsc)/./node_modules/next/dist/server/future/route-modules/app-route/module.compiled.js\");\n/* harmony import */ var next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var next_dist_server_future_route_kind__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! next/dist/server/future/route-kind */ \"(rsc)/./node_modules/next/dist/server/future/route-kind.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! next/dist/server/lib/patch-fetch */ \"(rsc)/./node_modules/next/dist/server/lib/patch-fetch.js\");\n/* harmony import */ var next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var C_workspace_MMOSinal_saas_panel_src_app_api_cloud_backups_id_download_route_ts__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! ./src/app/api/cloud-backups/[id]/download/route.ts */ \"(rsc)/./src/app/api/cloud-backups/[id]/download/route.ts\");\n\n\n\n\n// We inject the nextConfigOutput here so that we can use them in the route\n// module.\nconst nextConfigOutput = \"\"\nconst routeModule = new next_dist_server_future_route_modules_app_route_module_compiled__WEBPACK_IMPORTED_MODULE_0__.AppRouteRouteModule({\n    definition: {\n        kind: next_dist_server_future_route_kind__WEBPACK_IMPORTED_MODULE_1__.RouteKind.APP_ROUTE,\n        page: \"/api/cloud-backups/[id]/download/route\",\n        pathname: \"/api/cloud-backups/[id]/download\",\n        filename: \"route\",\n        bundlePath: \"app/api/cloud-backups/[id]/download/route\"\n    },\n    resolvedPagePath: \"C:\\\\workspace\\\\MMOSinal\\\\saas-panel\\\\src\\\\app\\\\api\\\\cloud-backups\\\\[id]\\\\download\\\\route.ts\",\n    nextConfigOutput,\n    userland: C_workspace_MMOSinal_saas_panel_src_app_api_cloud_backups_id_download_route_ts__WEBPACK_IMPORTED_MODULE_3__\n});\n// Pull out the exports that we need to expose from the module. This should\n// be eliminated when we've moved the other routes to the new format. These\n// are used to hook into the route.\nconst { requestAsyncStorage, staticGenerationAsyncStorage, serverHooks } = routeModule;\nconst originalPathname = \"/api/cloud-backups/[id]/download/route\";\nfunction patchFetch() {\n    return (0,next_dist_server_lib_patch_fetch__WEBPACK_IMPORTED_MODULE_2__.patchFetch)({\n        serverHooks,\n        staticGenerationAsyncStorage\n    });\n}\n\n\n//# sourceMappingURL=app-route.js.map//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9ub2RlX21vZHVsZXMvbmV4dC9kaXN0L2J1aWxkL3dlYnBhY2svbG9hZGVycy9uZXh0LWFwcC1sb2FkZXIuanM/bmFtZT1hcHAlMkZhcGklMkZjbG91ZC1iYWNrdXBzJTJGJTVCaWQlNUQlMkZkb3dubG9hZCUyRnJvdXRlJnBhZ2U9JTJGYXBpJTJGY2xvdWQtYmFja3VwcyUyRiU1QmlkJTVEJTJGZG93bmxvYWQlMkZyb3V0ZSZhcHBQYXRocz0mcGFnZVBhdGg9cHJpdmF0ZS1uZXh0LWFwcC1kaXIlMkZhcGklMkZjbG91ZC1iYWNrdXBzJTJGJTVCaWQlNUQlMkZkb3dubG9hZCUyRnJvdXRlLnRzJmFwcERpcj1DJTNBJTVDd29ya3NwYWNlJTVDTU1PU2luYWwlNUNzYWFzLXBhbmVsJTVDc3JjJTVDYXBwJnBhZ2VFeHRlbnNpb25zPXRzeCZwYWdlRXh0ZW5zaW9ucz10cyZwYWdlRXh0ZW5zaW9ucz1qc3gmcGFnZUV4dGVuc2lvbnM9anMmcm9vdERpcj1DJTNBJTVDd29ya3NwYWNlJTVDTU1PU2luYWwlNUNzYWFzLXBhbmVsJmlzRGV2PXRydWUmdHNjb25maWdQYXRoPXRzY29uZmlnLmpzb24mYmFzZVBhdGg9JmFzc2V0UHJlZml4PSZuZXh0Q29uZmlnT3V0cHV0PSZwcmVmZXJyZWRSZWdpb249Jm1pZGRsZXdhcmVDb25maWc9ZTMwJTNEISIsIm1hcHBpbmdzIjoiOzs7Ozs7Ozs7Ozs7Ozs7QUFBc0c7QUFDdkM7QUFDYztBQUMyQztBQUN4SDtBQUNBO0FBQ0E7QUFDQSx3QkFBd0IsZ0hBQW1CO0FBQzNDO0FBQ0EsY0FBYyx5RUFBUztBQUN2QjtBQUNBO0FBQ0E7QUFDQTtBQUNBLEtBQUs7QUFDTDtBQUNBO0FBQ0EsWUFBWTtBQUNaLENBQUM7QUFDRDtBQUNBO0FBQ0E7QUFDQSxRQUFRLGlFQUFpRTtBQUN6RTtBQUNBO0FBQ0EsV0FBVyw0RUFBVztBQUN0QjtBQUNBO0FBQ0EsS0FBSztBQUNMO0FBQ3VIOztBQUV2SCIsInNvdXJjZXMiOlsid2VicGFjazovL21tb3NpbmFsLXNhYXMtcGFuZWwvPzZmOWIiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgQXBwUm91dGVSb3V0ZU1vZHVsZSB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL2Z1dHVyZS9yb3V0ZS1tb2R1bGVzL2FwcC1yb3V0ZS9tb2R1bGUuY29tcGlsZWRcIjtcbmltcG9ydCB7IFJvdXRlS2luZCB9IGZyb20gXCJuZXh0L2Rpc3Qvc2VydmVyL2Z1dHVyZS9yb3V0ZS1raW5kXCI7XG5pbXBvcnQgeyBwYXRjaEZldGNoIGFzIF9wYXRjaEZldGNoIH0gZnJvbSBcIm5leHQvZGlzdC9zZXJ2ZXIvbGliL3BhdGNoLWZldGNoXCI7XG5pbXBvcnQgKiBhcyB1c2VybGFuZCBmcm9tIFwiQzpcXFxcd29ya3NwYWNlXFxcXE1NT1NpbmFsXFxcXHNhYXMtcGFuZWxcXFxcc3JjXFxcXGFwcFxcXFxhcGlcXFxcY2xvdWQtYmFja3Vwc1xcXFxbaWRdXFxcXGRvd25sb2FkXFxcXHJvdXRlLnRzXCI7XG4vLyBXZSBpbmplY3QgdGhlIG5leHRDb25maWdPdXRwdXQgaGVyZSBzbyB0aGF0IHdlIGNhbiB1c2UgdGhlbSBpbiB0aGUgcm91dGVcbi8vIG1vZHVsZS5cbmNvbnN0IG5leHRDb25maWdPdXRwdXQgPSBcIlwiXG5jb25zdCByb3V0ZU1vZHVsZSA9IG5ldyBBcHBSb3V0ZVJvdXRlTW9kdWxlKHtcbiAgICBkZWZpbml0aW9uOiB7XG4gICAgICAgIGtpbmQ6IFJvdXRlS2luZC5BUFBfUk9VVEUsXG4gICAgICAgIHBhZ2U6IFwiL2FwaS9jbG91ZC1iYWNrdXBzL1tpZF0vZG93bmxvYWQvcm91dGVcIixcbiAgICAgICAgcGF0aG5hbWU6IFwiL2FwaS9jbG91ZC1iYWNrdXBzL1tpZF0vZG93bmxvYWRcIixcbiAgICAgICAgZmlsZW5hbWU6IFwicm91dGVcIixcbiAgICAgICAgYnVuZGxlUGF0aDogXCJhcHAvYXBpL2Nsb3VkLWJhY2t1cHMvW2lkXS9kb3dubG9hZC9yb3V0ZVwiXG4gICAgfSxcbiAgICByZXNvbHZlZFBhZ2VQYXRoOiBcIkM6XFxcXHdvcmtzcGFjZVxcXFxNTU9TaW5hbFxcXFxzYWFzLXBhbmVsXFxcXHNyY1xcXFxhcHBcXFxcYXBpXFxcXGNsb3VkLWJhY2t1cHNcXFxcW2lkXVxcXFxkb3dubG9hZFxcXFxyb3V0ZS50c1wiLFxuICAgIG5leHRDb25maWdPdXRwdXQsXG4gICAgdXNlcmxhbmRcbn0pO1xuLy8gUHVsbCBvdXQgdGhlIGV4cG9ydHMgdGhhdCB3ZSBuZWVkIHRvIGV4cG9zZSBmcm9tIHRoZSBtb2R1bGUuIFRoaXMgc2hvdWxkXG4vLyBiZSBlbGltaW5hdGVkIHdoZW4gd2UndmUgbW92ZWQgdGhlIG90aGVyIHJvdXRlcyB0byB0aGUgbmV3IGZvcm1hdC4gVGhlc2Vcbi8vIGFyZSB1c2VkIHRvIGhvb2sgaW50byB0aGUgcm91dGUuXG5jb25zdCB7IHJlcXVlc3RBc3luY1N0b3JhZ2UsIHN0YXRpY0dlbmVyYXRpb25Bc3luY1N0b3JhZ2UsIHNlcnZlckhvb2tzIH0gPSByb3V0ZU1vZHVsZTtcbmNvbnN0IG9yaWdpbmFsUGF0aG5hbWUgPSBcIi9hcGkvY2xvdWQtYmFja3Vwcy9baWRdL2Rvd25sb2FkL3JvdXRlXCI7XG5mdW5jdGlvbiBwYXRjaEZldGNoKCkge1xuICAgIHJldHVybiBfcGF0Y2hGZXRjaCh7XG4gICAgICAgIHNlcnZlckhvb2tzLFxuICAgICAgICBzdGF0aWNHZW5lcmF0aW9uQXN5bmNTdG9yYWdlXG4gICAgfSk7XG59XG5leHBvcnQgeyByb3V0ZU1vZHVsZSwgcmVxdWVzdEFzeW5jU3RvcmFnZSwgc3RhdGljR2VuZXJhdGlvbkFzeW5jU3RvcmFnZSwgc2VydmVySG9va3MsIG9yaWdpbmFsUGF0aG5hbWUsIHBhdGNoRmV0Y2gsICB9O1xuXG4vLyMgc291cmNlTWFwcGluZ1VSTD1hcHAtcm91dGUuanMubWFwIl0sIm5hbWVzIjpbXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&page=%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!\n");

/***/ }),

/***/ "(rsc)/./src/app/api/cloud-backups/[id]/download/route.ts":
/*!**********************************************************!*\
  !*** ./src/app/api/cloud-backups/[id]/download/route.ts ***!
  \**********************************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   POST: () => (/* binding */ POST)\n/* harmony export */ });\n/* harmony import */ var next_server__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! next/server */ \"(rsc)/./node_modules/next/dist/api/server.js\");\n/* harmony import */ var _aws_sdk_client_s3__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! @aws-sdk/client-s3 */ \"@aws-sdk/client-s3\");\n/* harmony import */ var _aws_sdk_client_s3__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(_aws_sdk_client_s3__WEBPACK_IMPORTED_MODULE_1__);\n/* harmony import */ var _aws_sdk_s3_request_presigner__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! @aws-sdk/s3-request-presigner */ \"(rsc)/./node_modules/@aws-sdk/s3-request-presigner/dist-es/index.js\");\n/* harmony import */ var next_headers__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! next/headers */ \"(rsc)/./node_modules/next/dist/api/headers.js\");\n/* harmony import */ var _lib_prisma__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(/*! @/lib/prisma */ \"(rsc)/./src/lib/prisma.ts\");\n\n\n\n\n\nconst r2Client = new _aws_sdk_client_s3__WEBPACK_IMPORTED_MODULE_1__.S3Client({\n    region: \"auto\",\n    endpoint: \"https://6fdfec3f9a31c5b8b47308c2183d90ae.r2.cloudflarestorage.com\",\n    credentials: {\n        accessKeyId: \"a6537c909f7075683bdd84a2b59d89ee\",\n        secretAccessKey: \"7abc6d3788fca3541e2d50e1885a09795a679b1e2ba06c6fa0b7c75c7ca25792\"\n    },\n    forcePathStyle: true\n});\nasync function POST(request, { params }) {\n    try {\n        // Validate license token\n        const authHeader = (0,next_headers__WEBPACK_IMPORTED_MODULE_3__.headers)().get(\"authorization\");\n        const deviceIdHeader = (0,next_headers__WEBPACK_IMPORTED_MODULE_3__.headers)().get(\"x-device-id\");\n        if (!authHeader || !authHeader.startsWith(\"Bearer \")) {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Invalid authorization\"\n            }, {\n                status: 401\n            });\n        }\n        const licenseToken = authHeader.replace(\"Bearer \", \"\");\n        console.log(\"\\uD83D\\uDCE5 Download request - License:\", licenseToken.substring(0, 10) + \"...\", \"DeviceId:\", deviceIdHeader);\n        const userInfo = await validateLicenseToken(licenseToken, deviceIdHeader);\n        if (!userInfo) {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Invalid license\"\n            }, {\n                status: 401\n            });\n        }\n        const backupId = params.id;\n        // Verify backup exists and belongs to user\n        const backup = await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.cloudBackup.findUnique({\n            where: {\n                id: backupId\n            }\n        });\n        if (!backup) {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Backup not found\"\n            }, {\n                status: 404\n            });\n        }\n        if (backup.userId !== userInfo.userId) {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Unauthorized\"\n            }, {\n                status: 403\n            });\n        }\n        if (backup.status !== \"UPLOADED\") {\n            return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n                error: \"Backup not available for download\"\n            }, {\n                status: 400\n            });\n        }\n        // Generate presigned download URL\n        const getCommand = new _aws_sdk_client_s3__WEBPACK_IMPORTED_MODULE_1__.GetObjectCommand({\n            Bucket: \"mmosinal\",\n            Key: backup.fileUrl,\n            ResponseContentDisposition: `attachment; filename=\"${backup.name}\"`\n        });\n        const downloadUrl = await (0,_aws_sdk_s3_request_presigner__WEBPACK_IMPORTED_MODULE_2__.getSignedUrl)(r2Client, getCommand, {\n            expiresIn: 3600 // 1 hour\n        });\n        // Update download stats\n        await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.cloudBackup.update({\n            where: {\n                id: backupId\n            },\n            data: {\n                updatedAt: new Date()\n            }\n        });\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            downloadUrl,\n            expiresIn: 3600,\n            fileName: backup.name,\n            fileSize: Number(backup.fileSize)\n        });\n    } catch (error) {\n        console.error(\"Generate download URL error:\", error);\n        return next_server__WEBPACK_IMPORTED_MODULE_0__.NextResponse.json({\n            error: \"Failed to generate download URL\"\n        }, {\n            status: 500\n        });\n    }\n}\nasync function validateLicenseToken(token, deviceId) {\n    try {\n        console.log(\"\\uD83D\\uDD0D Validating license token:\", token.substring(0, 10) + \"...\", \"deviceId:\", deviceId);\n        // First, try to find activation with both licenseKey and deviceId\n        if (deviceId) {\n            const activationWithDevice = await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.licenseActivation.findFirst({\n                where: {\n                    deviceId: deviceId,\n                    license: {\n                        key: token\n                    }\n                },\n                include: {\n                    license: {\n                        include: {\n                            user: true\n                        }\n                    }\n                }\n            });\n            if (activationWithDevice) {\n                console.log(\"✅ Found activation with deviceId:\", activationWithDevice.deviceId);\n                return {\n                    userId: activationWithDevice.license.userId,\n                    licenseId: activationWithDevice.license.id,\n                    deviceId: activationWithDevice.deviceId\n                };\n            }\n            console.log(\"⚠️ No activation found for deviceId, trying to create one...\");\n            // Try to find the license and create activation for this device\n            const license = await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.license.findFirst({\n                where: {\n                    key: token,\n                    status: \"ACTIVE\"\n                },\n                include: {\n                    user: true\n                }\n            });\n            if (license) {\n                console.log(\"\\uD83D\\uDD27 Creating new activation for deviceId:\", deviceId);\n                // Create new activation for this device\n                const newActivation = await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.licenseActivation.create({\n                    data: {\n                        licenseId: license.id,\n                        deviceId: deviceId,\n                        deviceName: \"MMOSinal Desktop\",\n                        activatedAt: new Date(),\n                        lastSeen: new Date()\n                    },\n                    include: {\n                        license: {\n                            include: {\n                                user: true\n                            }\n                        }\n                    }\n                });\n                console.log(\"✅ Created new activation:\", newActivation.id);\n                return {\n                    userId: newActivation.license.userId,\n                    licenseId: newActivation.license.id,\n                    deviceId: newActivation.deviceId\n                };\n            }\n        }\n        // Fallback: try any activation for this license key\n        const activation = await _lib_prisma__WEBPACK_IMPORTED_MODULE_4__.prisma.licenseActivation.findFirst({\n            where: {\n                license: {\n                    key: token\n                }\n            },\n            include: {\n                license: {\n                    include: {\n                        user: true\n                    }\n                }\n            }\n        });\n        if (!activation) {\n            console.log(\"❌ No activation found for license key\");\n            return null;\n        }\n        console.log(\"✅ Found fallback activation:\", activation.deviceId);\n        return {\n            userId: activation.license.userId,\n            licenseId: activation.license.id,\n            deviceId: activation.deviceId\n        };\n    } catch (error) {\n        console.error(\"Error validating license token:\", error);\n        return null;\n    }\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHJzYykvLi9zcmMvYXBwL2FwaS9jbG91ZC1iYWNrdXBzL1tpZF0vZG93bmxvYWQvcm91dGUudHMiLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7OztBQUF1RDtBQUNRO0FBQ0g7QUFDdEI7QUFDRDtBQUVyQyxNQUFNTSxXQUFXLElBQUlMLHdEQUFRQSxDQUFDO0lBQzVCTSxRQUFRO0lBQ1JDLFVBQVVDLG1FQUFrQztJQUM1Q0csYUFBYTtRQUNYQyxhQUFhSixrQ0FBb0M7UUFDakRNLGlCQUFpQk4sa0VBQW9DO0lBQ3ZEO0lBQ0FRLGdCQUFnQjtBQUNsQjtBQUVPLGVBQWVDLEtBQ3BCQyxPQUFvQixFQUNwQixFQUFFQyxNQUFNLEVBQThCO0lBRXRDLElBQUk7UUFDRix5QkFBeUI7UUFDekIsTUFBTUMsYUFBYWpCLHFEQUFPQSxHQUFHa0IsR0FBRyxDQUFDO1FBQ2pDLE1BQU1DLGlCQUFpQm5CLHFEQUFPQSxHQUFHa0IsR0FBRyxDQUFDO1FBRXJDLElBQUksQ0FBQ0QsY0FBYyxDQUFDQSxXQUFXRyxVQUFVLENBQUMsWUFBWTtZQUNwRCxPQUFPeEIscURBQVlBLENBQUN5QixJQUFJLENBQUM7Z0JBQUVDLE9BQU87WUFBd0IsR0FBRztnQkFBRUMsUUFBUTtZQUFJO1FBQzdFO1FBRUEsTUFBTUMsZUFBZVAsV0FBV1EsT0FBTyxDQUFDLFdBQVc7UUFDbkRDLFFBQVFDLEdBQUcsQ0FBQyw0Q0FBa0NILGFBQWFJLFNBQVMsQ0FBQyxHQUFHLE1BQU0sT0FBTyxhQUFhVDtRQUVsRyxNQUFNVSxXQUFXLE1BQU1DLHFCQUFxQk4sY0FBY0w7UUFDMUQsSUFBSSxDQUFDVSxVQUFVO1lBQ2IsT0FBT2pDLHFEQUFZQSxDQUFDeUIsSUFBSSxDQUFDO2dCQUFFQyxPQUFPO1lBQWtCLEdBQUc7Z0JBQUVDLFFBQVE7WUFBSTtRQUN2RTtRQUVBLE1BQU1RLFdBQVdmLE9BQU9nQixFQUFFO1FBRTFCLDJDQUEyQztRQUMzQyxNQUFNQyxTQUFTLE1BQU1oQywrQ0FBTUEsQ0FBQ2lDLFdBQVcsQ0FBQ0Ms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QUFDRiIsInNvdXJjZXMiOlsid2VicGFjazovL21tb3NpbmFsLXNhYXMtcGFuZWwvLi9zcmMvYXBwL2FwaS9jbG91ZC1iYWNrdXBzL1tpZF0vZG93bmxvYWQvcm91dGUudHM/YmNlOCJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBOZXh0UmVxdWVzdCwgTmV4dFJlc3BvbnNlIH0gZnJvbSAnbmV4dC9zZXJ2ZXInXG5pbXBvcnQgeyBTM0NsaWVudCwgR2V0T2JqZWN0Q29tbWFuZCB9IGZyb20gJ0Bhd3Mtc2RrL2NsaWVudC1zMydcbmltcG9ydCB7IGdldFNpZ25lZFVybCB9IGZyb20gJ0Bhd3Mtc2RrL3MzLXJlcXVlc3QtcHJlc2lnbmVyJ1xuaW1wb3J0IHsgaGVhZGVycyB9IGZyb20gJ25leHQvaGVhZGVycydcbmltcG9ydCB7IHByaXNtYSB9IGZyb20gJ0AvbGliL3ByaXNtYSdcblxuY29uc3QgcjJDbGllbnQgPSBuZXcgUzNDbGllbnQoe1xuICByZWdpb246ICdhdXRvJyxcbiAgZW5kcG9pbnQ6IHByb2Nlc3MuZW52LkNMT1VERkxBUkVfUjJfRU5EUE9JTlQsXG4gIGNyZWRlbnRpYWxzOiB7XG4gICAgYWNjZXNzS2V5SWQ6IHByb2Nlc3MuZW52LkNMT1VERkxBUkVfUjJfQUNDRVNTX0tFWSEsXG4gICAgc2VjcmV0QWNjZXNzS2V5OiBwcm9jZXNzLmVudi5DTE9VREZMQVJFX1IyX1NFQ1JFVF9LRVkhLFxuICB9LFxuICBmb3JjZVBhdGhTdHlsZTogdHJ1ZSxcbn0pXG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBQT1NUKFxuICByZXF1ZXN0OiBOZXh0UmVxdWVzdCxcbiAgeyBwYXJhbXMgfTogeyBwYXJhbXM6IHsgaWQ6IHN0cmluZyB9IH1cbikge1xuICB0cnkge1xuICAgIC8vIFZhbGlkYXRlIGxpY2Vuc2UgdG9rZW5cbiAgICBjb25zdCBhdXRoSGVhZGVyID0gaGVhZGVycygpLmdldCgnYXV0aG9yaXphdGlvbicpXG4gICAgY29uc3QgZGV2aWNlSWRIZWFkZXIgPSBoZWFkZXJzKCkuZ2V0KCd4LWRldmljZS1pZCcpXG4gICAgXG4gICAgaWYgKCFhdXRoSGVhZGVyIHx8ICFhdXRoSGVhZGVyLnN0YXJ0c1dpdGgoJ0JlYXJlciAnKSkge1xuICAgICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgZXJyb3I6ICdJbnZhbGlkIGF1dGhvcml6YXRpb24nIH0sIHsgc3RhdHVzOiA0MDEgfSlcbiAgICB9XG5cbiAgICBjb25zdCBsaWNlbnNlVG9rZW4gPSBhdXRoSGVhZGVyLnJlcGxhY2UoJ0JlYXJlciAnLCAnJylcbiAgICBjb25zb2xlLmxvZygn8J+TpSBEb3dubG9hZCByZXF1ZXN0IC0gTGljZW5zZTonLCBsaWNlbnNlVG9rZW4uc3Vic3RyaW5nKDAsIDEwKSArICcuLi4nLCAnRGV2aWNlSWQ6JywgZGV2aWNlSWRIZWFkZXIpXG4gICAgXG4gICAgY29uc3QgdXNlckluZm8gPSBhd2FpdCB2YWxpZGF0ZUxpY2Vuc2VUb2tlbihsaWNlbnNlVG9rZW4sIGRldmljZUlkSGVhZGVyKVxuICAgIGlmICghdXNlckluZm8pIHtcbiAgICAgIHJldHVybiBOZXh0UmVzcG9uc2UuanNvbih7IGVycm9yOiAnSW52YWxpZCBsaWNlbnNlJyB9LCB7IHN0YXR1czogNDAxIH0pXG4gICAgfVxuXG4gICAgY29uc3QgYmFja3VwSWQgPSBwYXJhbXMuaWRcblxuICAgIC8vIFZlcmlmeSBiYWNrdXAgZXhpc3RzIGFuZCBiZWxvbmdzIHRvIHVzZXJcbiAgICBjb25zdCBiYWNrdXAgPSBhd2FpdCBwcmlzbWEuY2xvdWRCYWNrdXAuZmluZFVuaXF1ZSh7XG4gICAgICB3aGVyZTogeyBpZDogYmFja3VwSWQgfVxuICAgIH0pXG5cbiAgICBpZiAoIWJhY2t1cCkge1xuICAgICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgZXJyb3I6ICdCYWNrdXAgbm90IGZvdW5kJyB9LCB7IHN0YXR1czogNDA0IH0pXG4gICAgfVxuXG4gICAgaWYgKGJhY2t1cC51c2VySWQgIT09IHVzZXJJbmZvLnVzZXJJZCkge1xuICAgICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgZXJyb3I6ICdVbmF1dGhvcml6ZWQnIH0sIHsgc3RhdHVzOiA0MDMgfSlcbiAgICB9XG5cbiAgICBpZiAoYmFja3VwLnN0YXR1cyAhPT0gJ1VQTE9BREVEJykge1xuICAgICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHsgXG4gICAgICAgIGVycm9yOiAnQmFja3VwIG5vdCBhdmFpbGFibGUgZm9yIGRvd25sb2FkJyBcbiAgICAgIH0sIHsgc3RhdHVzOiA0MDAgfSlcbiAgICB9XG5cbiAgICAvLyBHZW5lcmF0ZSBwcmVzaWduZWQgZG93bmxvYWQgVVJMXG4gICAgY29uc3QgZ2V0Q29tbWFuZCA9IG5ldyBHZXRPYmplY3RDb21tYW5kKHtcbiAgICAgIEJ1Y2tldDogcHJvY2Vzcy5lbnYuQ0xPVURGTEFSRV9SMl9CVUNLRVQhLFxuICAgICAgS2V5OiBiYWNrdXAuZmlsZVVybCxcbiAgICAgIFJlc3BvbnNlQ29udGVudERpc3Bvc2l0aW9uOiBgYXR0YWNobWVudDsgZmlsZW5hbWU9XCIke2JhY2t1cC5uYW1lfVwiYFxuICAgIH0pXG5cbiAgICBjb25zdCBkb3dubG9hZFVybCA9IGF3YWl0IGdldFNpZ25lZFVybChyMkNsaWVudCwgZ2V0Q29tbWFuZCwge1xuICAgICAgZXhwaXJlc0luOiAzNjAwIC8vIDEgaG91clxuICAgIH0pXG5cbiAgICAvLyBVcGRhdGUgZG93bmxvYWQgc3RhdHNcbiAgICBhd2FpdCBwcmlzbWEuY2xvdWRCYWNrdXAudXBkYXRlKHtcbiAgICAgIHdoZXJlOiB7IGlkOiBiYWNrdXBJZCB9LFxuICAgICAgZGF0YToge1xuICAgICAgICB1cGRhdGVkQXQ6IG5ldyBEYXRlKClcbiAgICAgIH1cbiAgICB9KVxuXG4gICAgcmV0dXJuIE5leHRSZXNwb25zZS5qc29uKHtcbiAgICAgIGRvd25sb2FkVXJsLFxuICAgICAgZXhwaXJlc0luOiAzNjAwLFxuICAgICAgZmlsZU5hbWU6IGJhY2t1cC5uYW1lLFxuICAgICAgZmlsZVNpemU6IE51bWJlcihiYWNrdXAuZmlsZVNpemUpXG4gICAgfSlcblxuICB9IGNhdGNoIChlcnJvcikge1xuICAgIGNvbnNvbGUuZXJyb3IoJ0dlbmVyYXRlIGRvd25sb2FkIFVSTCBlcnJvcjonLCBlcnJvcilcbiAgICByZXR1cm4gTmV4dFJlc3BvbnNlLmpzb24oXG4gICAgICB7IGVycm9yOiAnRmFpbGVkIHRvIGdlbmVyYXRlIGRvd25sb2FkIFVSTCcgfSxcbiAgICAgIHsgc3RhdHVzOiA1MDAgfVxuICAgIClcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiB2YWxpZGF0ZUxpY2Vuc2VUb2tlbih0b2tlbjogc3RyaW5nLCBkZXZpY2VJZD86IHN0cmluZykge1xuICB0cnkge1xuICAgIGNvbnNvbGUubG9nKCfwn5SNIFZhbGlkYXRpbmcgbGljZW5zZSB0b2tlbjonLCB0b2tlbi5zdWJzdHJpbmcoMCwgMTApICsgJy4uLicsICdkZXZpY2VJZDonLCBkZXZpY2VJZClcbiAgICBcbiAgICAvLyBGaXJzdCwgdHJ5IHRvIGZpbmQgYWN0aXZhdGlvbiB3aXRoIGJvdGggbGljZW5zZUtleSBhbmQgZGV2aWNlSWRcbiAgICBpZiAoZGV2aWNlSWQpIHtcbiAgICAgIGNvbnN0IGFjdGl2YXRpb25XaXRoRGV2aWNlID0gYXdhaXQgcHJpc21hLmxpY2Vuc2VBY3RpdmF0aW9uLmZpbmRGaXJzdCh7XG4gICAgICAgIHdoZXJlOiB7XG4gICAgICAgICAgZGV2aWNlSWQ6IGRldmljZUlkLFxuICAgICAgICAgIGxpY2Vuc2U6IHtcbiAgICAgICAgICAgIGtleTogdG9rZW5cbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIGluY2x1ZGU6IHtcbiAgICAgICAgICBsaWNlbnNlOiB7XG4gICAgICAgICAgICBpbmNsdWRlOiB7XG4gICAgICAgICAgICAgIHVzZXI6IHRydWVcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pXG5cbiAgICAgIGlmIChhY3RpdmF0aW9uV2l0aERldmljZSkge1xuICAgICAgICBjb25zb2xlLmxvZygn4pyFIEZvdW5kIGFjdGl2YXRpb24gd2l0aCBkZXZpY2VJZDonLCBhY3RpdmF0aW9uV2l0aERldmljZS5kZXZpY2VJZClcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICB1c2VySWQ6IGFjdGl2YXRpb25XaXRoRGV2aWNlLmxpY2Vuc2UudXNlcklkLFxuICAgICAgICAgIGxpY2Vuc2VJZDogYWN0aXZhdGlvbldpdGhEZXZpY2UubGljZW5zZS5pZCxcbiAgICAgICAgICBkZXZpY2VJZDogYWN0aXZhdGlvbldpdGhEZXZpY2UuZGV2aWNlSWRcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgXG4gICAgICBjb25zb2xlLmxvZygn4pqg77iPIE5vIGFjdGl2YXRpb24gZm91bmQgZm9yIGRldmljZUlkLCB0cnlpbmcgdG8gY3JlYXRlIG9uZS4uLicpXG4gICAgICBcbiAgICAgIC8vIFRyeSB0byBmaW5kIHRoZSBsaWNlbnNlIGFuZCBjcmVhdGUgYWN0aXZhdGlvbiBmb3IgdGhpcyBkZXZpY2VcbiAgICAgIGNvbnN0IGxpY2Vuc2UgPSBhd2FpdCBwcmlzbWEubGljZW5zZS5maW5kRmlyc3Qoe1xuICAgICAgICB3aGVyZTogeyBcbiAgICAgICAgICBrZXk6IHRva2VuLFxuICAgICAgICAgIHN0YXR1czogJ0FDVElWRSdcbiAgICAgICAgfSxcbiAgICAgICAgaW5jbHVkZToge1xuICAgICAgICAgIHVzZXI6IHRydWVcbiAgICAgICAgfVxuICAgICAgfSlcblxuICAgICAgaWYgKGxpY2Vuc2UpIHtcbiAgICAgICAgY29uc29sZS5sb2coJ/CflKcgQ3JlYXRpbmcgbmV3IGFjdGl2YXRpb24gZm9yIGRldmljZUlkOicsIGRldmljZUlkKVxuICAgICAgICBcbiAgICAgICAgLy8gQ3JlYXRlIG5ldyBhY3RpdmF0aW9uIGZvciB0aGlzIGRldmljZVxuICAgICAgICBjb25zdCBuZXdBY3RpdmF0aW9uID0gYXdhaXQgcHJpc21hLmxpY2Vuc2VBY3RpdmF0aW9uLmNyZWF0ZSh7XG4gICAgICAgICAgZGF0YToge1xuICAgICAgICAgICAgbGljZW5zZUlkOiBsaWNlbnNlLmlkLFxuICAgICAgICAgICAgZGV2aWNlSWQ6IGRldmljZUlkLFxuICAgICAgICAgICAgZGV2aWNlTmFtZTogJ01NT1NpbmFsIERlc2t0b3AnLFxuICAgICAgICAgICAgYWN0aXZhdGVkQXQ6IG5ldyBEYXRlKCksXG4gICAgICAgICAgICBsYXN0U2VlbjogbmV3IERhdGUoKVxuICAgICAgICAgIH0sXG4gICAgICAgICAgaW5jbHVkZToge1xuICAgICAgICAgICAgbGljZW5zZToge1xuICAgICAgICAgICAgICBpbmNsdWRlOiB7XG4gICAgICAgICAgICAgICAgdXNlcjogdHJ1ZVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuXG4gICAgICAgIGNvbnNvbGUubG9nKCfinIUgQ3JlYXRlZCBuZXcgYWN0aXZhdGlvbjonLCBuZXdBY3RpdmF0aW9uLmlkKVxuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHVzZXJJZDogbmV3QWN0aXZhdGlvbi5saWNlbnNlLnVzZXJJZCxcbiAgICAgICAgICBsaWNlbnNlSWQ6IG5ld0FjdGl2YXRpb24ubGljZW5zZS5pZCxcbiAgICAgICAgICBkZXZpY2VJZDogbmV3QWN0aXZhdGlvbi5kZXZpY2VJZFxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRmFsbGJhY2s6IHRyeSBhbnkgYWN0aXZhdGlvbiBmb3IgdGhpcyBsaWNlbnNlIGtleVxuICAgIGNvbnN0IGFjdGl2YXRpb24gPSBhd2FpdCBwcmlzbWEubGljZW5zZUFjdGl2YXRpb24uZmluZEZpcnN0KHtcbiAgICAgIHdoZXJlOiB7XG4gICAgICAgIGxpY2Vuc2U6IHtcbiAgICAgICAgICBrZXk6IHRva2VuXG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBpbmNsdWRlOiB7XG4gICAgICAgIGxpY2Vuc2U6IHtcbiAgICAgICAgICBpbmNsdWRlOiB7XG4gICAgICAgICAgICB1c2VyOiB0cnVlXG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSlcblxuICAgIGlmICghYWN0aXZhdGlvbikge1xuICAgICAgY29uc29sZS5sb2coJ+KdjCBObyBhY3RpdmF0aW9uIGZvdW5kIGZvciBsaWNlbnNlIGtleScpXG4gICAgICByZXR1cm4gbnVsbFxuICAgIH1cblxuICAgIGNvbnNvbGUubG9nKCfinIUgRm91bmQgZmFsbGJhY2sgYWN0aXZhdGlvbjonLCBhY3RpdmF0aW9uLmRldmljZUlkKVxuICAgIHJldHVybiB7XG4gICAgICB1c2VySWQ6IGFjdGl2YXRpb24ubGljZW5zZS51c2VySWQsXG4gICAgICBsaWNlbnNlSWQ6IGFjdGl2YXRpb24ubGljZW5zZS5pZCxcbiAgICAgIGRldmljZUlkOiBhY3RpdmF0aW9uLmRldmljZUlkXG4gICAgfVxuICB9IGNhdGNoIChlcnJvcikge1xuICAgIGNvbnNvbGUuZXJyb3IoJ0Vycm9yIHZhbGlkYXRpbmcgbGljZW5zZSB0b2tlbjonLCBlcnJvcilcbiAgICByZXR1cm4gbnVsbFxuICB9XG59Il0sIm5hbWVzIjpbIk5leHRSZXNwb25zZSIsIlMzQ2xpZW50IiwiR2V0T2JqZWN0Q29tbWFuZCIsImdldFNpZ25lZFVybCIsImhlYWRlcnMiLCJwcmlzbWEiLCJyMkNsaWVudCIsInJlZ2lvbiIsImVuZHBvaW50IiwicHJvY2VzcyIsImVudiIsIkNMT1VERkxBUkVfUjJfRU5EUE9JTlQiLCJjcmVkZW50aWFscyIsImFjY2Vzc0tleUlkIiwiQ0xPVURGTEFSRV9SMl9BQ0NFU1NfS0VZIiwic2VjcmV0QWNjZXNzS2V5IiwiQ0xPVURGTEFSRV9SMl9TRUNSRVRfS0VZIiwiZm9yY2VQYXRoU3R5bGUiLCJQT1NUIiwicmVxdWVzdCIsInBhcmFtcyIsImF1dGhIZWFkZXIiLCJnZXQiLCJkZXZpY2VJZEhlYWRlciIsInN0YXJ0c1dpdGgiLCJqc29uIiwiZXJyb3IiLCJzdGF0dXMiLCJsaWNlbnNlVG9rZW4iLCJyZXBsYWNlIiwiY29uc29sZSIsImxvZyIsInN1YnN0cmluZyIsInVzZXJJbmZvIiwidmFsaWRhdGVMaWNlbnNlVG9rZW4iLCJiYWNrdXBJZCIsImlkIiwiYmFja3VwIiwiY2xvdWRCYWNrdXAiLCJmaW5kVW5pcXVlIiwid2hlcmUiLCJ1c2VySWQiLCJnZXRDb21tYW5kIiwiQnVja2V0IiwiQ0xPVURGTEFSRV9SMl9CVUNLRVQiLCJLZXkiLCJmaWxlVXJsIiwiUmVzcG9uc2VDb250ZW50RGlzcG9zaXRpb24iLCJuYW1lIiwiZG93bmxvYWRVcmwiLCJleHBpcmVzSW4iLCJ1cGRhdGUiLCJkYXRhIiwidXBkYXRlZEF0IiwiRGF0ZSIsImZpbGVOYW1lIiwiZmlsZVNpemUiLCJOdW1iZXIiLCJ0b2tlbiIsImRldmljZUlkIiwiYWN0aXZhdGlvbldpdGhEZXZpY2UiLCJsaWNlbnNlQWN0aXZhdGlvbiIsImZpbmRGaXJzdCIsImxpY2Vuc2UiLCJrZXkiLCJpbmNsdWRlIiwidXNlciIsImxpY2Vuc2VJZCIsIm5ld0FjdGl2YXRpb24iLCJjcmVhdGUiLCJkZXZpY2VOYW1lIiwiYWN0aXZhdGVkQXQiLCJsYXN0U2VlbiIsImFjdGl2YXRpb24iXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(rsc)/./src/app/api/cloud-backups/[id]/download/route.ts\n");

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
var __webpack_require__ = require("../../../../../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/@smithy","vendor-chunks/@aws-sdk","vendor-chunks/uuid"], () => (__webpack_exec__("(rsc)/./node_modules/next/dist/build/webpack/loaders/next-app-loader.js?name=app%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&page=%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute&appPaths=&pagePath=private-next-app-dir%2Fapi%2Fcloud-backups%2F%5Bid%5D%2Fdownload%2Froute.ts&appDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel%5Csrc%5Capp&pageExtensions=tsx&pageExtensions=ts&pageExtensions=jsx&pageExtensions=js&rootDir=C%3A%5Cworkspace%5CMMOSinal%5Csaas-panel&isDev=true&tsconfigPath=tsconfig.json&basePath=&assetPrefix=&nextConfigOutput=&preferredRegion=&middlewareConfig=e30%3D!")));
module.exports = __webpack_exports__;

})();