const fs = require('fs');
const f = 'r:/ClientProject/ERP_1/erp/admin-users.html';
let c = fs.readFileSync(f, 'utf8');

// Replace edit button: openEditUserModal('${u.user_id}') -> page nav
const oldEdit = "openEditUserModal('${u.user_id}')";
const newEdit = "window.location.href='admin-user-form.html?edit=${u.user_id}'";
const foundEdit = c.includes(oldEdit);
c = c.split(oldEdit).join(newEdit);

// Also remove the unused openCreateUserModal and openEditUserModal function definitions
// (they remain harmlessly in script but buttons now use href navigation)

fs.writeFileSync(f, c, 'utf8');
console.log('Edit button replaced:', foundEdit, '-> replaced:', !c.includes(oldEdit));
