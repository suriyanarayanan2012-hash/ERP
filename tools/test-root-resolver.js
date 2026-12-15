const url1 = "http://127.0.0.1:5503/assets/js/components/erp-shell-loader.js";
const root1 = url1.replace(/\/assets\/js\/components\/erp-shell-loader\.js.*$/, "");
console.log("Root 1:", root1);
console.log("Sale tables:", root1 + "/tables/sale-tables.html");
console.log("Accounting:", root1 + "/accounting-dashboard.html");

const url2 = "file:///R:/ClientProject/ERP_1/erp/assets/js/components/erp-shell-loader.js";
const root2 = url2.replace(/\/assets\/js\/components\/erp-shell-loader\.js.*$/, "");
console.log("Root 2:", root2);
console.log("Sale tables:", root2 + "/tables/sale-tables.html");
console.log("Accounting:", root2 + "/accounting-dashboard.html");
