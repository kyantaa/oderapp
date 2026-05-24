/**
 * PizzaPOS – Backend Server
 * Node.js (không cần framework, chỉ dùng built-in modules)
 * Lưu dữ liệu vào file data/db.json
 *
 * Chạy: node server.js
 * Mặc định port 2005 → http://localhost:2005
 */

const http = require('http');
const fs   = require('fs');
const path = require('path');
const { URL } = require('url');

// ──────────────────────────────────────────────
// CONFIG
// ──────────────────────────────────────────────
const PORT    = process.env.PORT || 2005;
const DB_DIR  = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// ──────────────────────────────────────────────
// DEFAULT DATA (dùng khi chưa có db.json)
// ──────────────────────────────────────────────
const DEFAULT_DB = {
  tables: [
    {id:1,name:"Bàn 01",zone:"Trong nhà",cap:4,type:"Vuông",note:"",x:1,y:1},
    {id:2,name:"Bàn 02",zone:"Trong nhà",cap:4,type:"Vuông",note:"",x:2,y:1},
    {id:3,name:"Bàn 03",zone:"Trong nhà",cap:4,type:"Vuông",note:"",x:3,y:1},
    {id:4,name:"Bàn 04",zone:"Trong nhà",cap:6,type:"Chữ nhật",note:"",x:4,y:1},
    {id:5,name:"Bàn 05",zone:"Trong nhà",cap:6,type:"Chữ nhật",note:"",x:5,y:1},
    {id:6,name:"Bàn 06",zone:"Trong nhà",cap:2,type:"Tròn",note:"Bàn đôi",x:1,y:2},
    {id:7,name:"Bàn 07",zone:"Trong nhà",cap:2,type:"Tròn",note:"Bàn đôi",x:2,y:2},
    {id:8,name:"Bàn 08",zone:"Trong nhà",cap:8,type:"Chữ nhật",note:"Bàn nhóm",x:3,y:2},
    {id:9,name:"Bàn 09",zone:"Ngoài trời",cap:4,type:"Vuông",note:"",x:4,y:2},
    {id:10,name:"Bàn 10",zone:"Ngoài trời",cap:4,type:"Vuông",note:"",x:5,y:2},
    {id:11,name:"Bàn 11",zone:"Ngoài trời",cap:6,type:"Chữ nhật",note:"",x:1,y:3},
    {id:12,name:"Bàn 12",zone:"Ngoài trời",cap:6,type:"Chữ nhật",note:"",x:2,y:3},
    {id:13,name:"Phòng VIP 1",zone:"VIP",cap:10,type:"Dài",note:"Phòng riêng",x:3,y:3},
    {id:14,name:"Phòng VIP 2",zone:"VIP",cap:12,type:"Dài",note:"Phòng riêng",x:4,y:3},
    {id:15,name:"Quầy Bar",zone:"Bar",cap:1,type:"Ghế đơn",note:"",x:5,y:3},
  ],
  menu: [
    {id:1,name:"Pizza Pepperoni",cat:"Pizza",price:159000,desc:"Xúc xích pepperoni, phô mai mozzarella",icon:"🍕",show:true},
    {id:2,name:"Pizza Hải Sản",cat:"Pizza",price:189000,desc:"Tôm, mực, nghêu, sốt cà chua",icon:"🦐",show:true},
    {id:3,name:"Pizza BBQ Gà",cat:"Pizza",price:169000,desc:"Gà nướng BBQ, hành tây, ớt chuông",icon:"🍗",show:true},
    {id:4,name:"Pizza Bò Phô Mai",cat:"Pizza",price:179000,desc:"Thịt bò xay, phô mai 3 loại",icon:"🧀",show:true},
    {id:5,name:"Pizza Margherita",cat:"Pizza",price:139000,desc:"Sốt cà chua, phô mai, lá húng quế",icon:"🍕",show:true},
    {id:6,name:"Pizza Veggie",cat:"Pizza",price:149000,desc:"Rau củ hỗn hợp, không thịt",icon:"🥦",show:true},
    {id:7,name:"Spaghetti Bolognese",cat:"Mì ống",price:99000,desc:"Sốt thịt bò bằm truyền thống Ý",icon:"🍝",show:true},
    {id:8,name:"Fettuccine Carbonara",cat:"Mì ống",price:109000,desc:"Trứng, phô mai pecorino, pancetta",icon:"🍜",show:true},
    {id:9,name:"Penne Arrabbiata",cat:"Mì ống",price:89000,desc:"Sốt cà chua cay, tỏi, ớt",icon:"🌶",show:true},
    {id:10,name:"Bruschetta",cat:"Khai vị",price:59000,desc:"Bánh mì nướng, cà chua, tỏi, húng quế",icon:"🍞",show:true},
    {id:14,name:"Nước Ngọt",cat:"Đồ uống",price:29000,desc:"Coca, Pepsi, 7UP",icon:"🥤",show:true},
    {id:15,name:"Bia Heineken",cat:"Đồ uống",price:39000,desc:"Lon 330ml",icon:"🍺",show:true},
    {id:19,name:"Tiramisu",cat:"Tráng miệng",price:79000,desc:"Bánh Ý truyền thống, cà phê, mascarpone",icon:"🍰",show:true},
  ],
  status:  {},   // { tableId: {guests, note, openTime} }
  orders:  {},   // { tableId: [ticket, ...] }
  paid:    [],    // lịch sử thanh toán
  printTemplates: {
    receipt: `<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.4;">
      <div style="text-align:center;margin-bottom:16px;"><h2 style="margin:0;font-size:20px;">HÓA ĐƠN BÁN HÀNG</h2></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:13px;">
        <div><strong>Bàn:</strong> {{tableName}}</div>
        <div><strong>Khách:</strong> {{guests}}</div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:13px;">
        <div><strong>Phương thức:</strong> {{payMethod}}</div>
        <div><strong>Giờ:</strong> {{time}}</div>
      </div>
      <div style="border-top:1px dashed #ccc;margin:10px 0;"></div>
      <div>{{items}}</div>
      <div style="border-top:1px dashed #ccc;margin:10px 0;"></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;"><span>Tạm tính</span><span>{{subtotal}}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;"><span>VAT 10%</span><span>{{vat}}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:700;"><span>Tổng</span><span>{{total}}</span></div>
    </div>`,
    kitchen: `<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.4;">
      <div style="text-align:center;margin-bottom:16px;"><h2 style="margin:0;font-size:20px;">PHIẾU BẾP</h2></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:13px;">
        <div><strong>Bàn:</strong> {{tableName}}</div>
        <div><strong>Máy in:</strong> {{printer}}</div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:13px;">
        <div><strong>Giờ:</strong> {{time}}</div>
      </div>
      <div style="border-top:1px dashed #ccc;margin:10px 0;"></div>
      <div>{{items}}</div>
    </div>`
  }
};

// ──────────────────────────────────────────────
// DB HELPERS
// ──────────────────────────────────────────────
function loadDB() {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
      console.log('📄 Tạo mới db.json với dữ liệu mặc định');
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) {
    console.error('Lỗi đọc DB:', e.message);
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function saveDB(data) {
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    // Ghi vào file tạm rồi rename → tránh mất dữ liệu nếu crash giữa chừng
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
    return true;
  } catch (e) {
    console.error('Lỗi ghi DB:', e.message);
    return false;
  }
}

// ──────────────────────────────────────────────
// HTTP HELPERS
// ──────────────────────────────────────────────
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 5e6) req.destroy(); });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function serveFile(res, filePath, contentType) {
  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch {
    send(res, 404, { error: 'File not found' });
  }
}

// ──────────────────────────────────────────────
// ROUTER
// ──────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = requestUrl.pathname;
  const method = req.method.toUpperCase();

  // CORS preflight
  if (method === 'OPTIONS') { send(res, 204, {}); return; }

  // Chỉ log các request quan trọng (bỏ qua POST /api/state để tránh spam)
  const isAutoSave = method === 'POST' && pathname === '/api/state';
  if (!isAutoSave) console.log(`${method} ${pathname}`);

  // ── Serve static files ──
  if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    serveFile(res, path.join(__dirname, 'index.html'), 'text/html; charset=utf-8');
    return;
  }

  // ── API routes ──
  if (!pathname.startsWith('/api/')) {
    send(res, 404, { error: 'Not found' }); return;
  }

  try {
    const db = loadDB();

    // GET /api/state  → trả về toàn bộ state
    if (method === 'GET' && pathname === '/api/state') {
      send(res, 200, {
        tables: db.tables,
        menu: db.menu,
        status: db.status,
        orders: db.orders,
        paid: db.paid,
        printTemplates: db.printTemplates || {},
        kitchenPrinterMap: db.kitchenPrinterMap || {},
        autoPrintKitchen: db.autoPrintKitchen !== undefined ? db.autoPrintKitchen : true
      });
      return;
    }

    // POST /api/state  → lưu toàn bộ state (từ client gửi lên)
    if (method === 'POST' && pathname === '/api/state') {
      const body = await readBody(req);
      if (body.tables  !== undefined) db.tables  = body.tables;
      if (body.menu    !== undefined) db.menu    = body.menu;
      if (body.status  !== undefined) db.status  = body.status;
      if (body.orders  !== undefined) db.orders  = body.orders;
      if (body.paid    !== undefined) db.paid    = body.paid;
      if (body.printTemplates !== undefined) db.printTemplates = body.printTemplates;
      if (body.kitchenPrinterMap !== undefined) db.kitchenPrinterMap = body.kitchenPrinterMap;
      if (body.autoPrintKitchen  !== undefined) db.autoPrintKitchen  = body.autoPrintKitchen;
      const ok = saveDB(db);
      send(res, ok ? 200 : 500, { ok, saved: new Date().toISOString() });
      return;
    }

    // PUT /api/tables   → cập nhật danh sách bàn
    if (method === 'PUT' && pathname === '/api/tables') {
      const body = await readBody(req);
      db.tables = body;
      saveDB(db);
      send(res, 200, { ok: true });
      return;
    }

    // PUT /api/menu   → cập nhật menu
    if (method === 'PUT' && pathname === '/api/menu') {
      const body = await readBody(req);
      db.menu = body;
      saveDB(db);
      send(res, 200, { ok: true });
      return;
    }

    // PUT /api/status   → cập nhật trạng thái bàn
    if (method === 'PUT' && pathname === '/api/status') {
      const body = await readBody(req);
      db.status = body;
      saveDB(db);
      send(res, 200, { ok: true });
      return;
    }

    // PUT /api/orders   → cập nhật orders
    if (method === 'PUT' && pathname === '/api/orders') {
      const body = await readBody(req);
      db.orders = body;
      saveDB(db);
      send(res, 200, { ok: true });
      return;
    }

    // POST /api/paid   → thêm một record thanh toán
    if (method === 'POST' && pathname === '/api/paid') {
      const body = await readBody(req);
      db.paid = db.paid || [];
      db.paid.push({ ...body, savedAt: new Date().toISOString() });
      saveDB(db);
      send(res, 200, { ok: true });
      return;
    }

    send(res, 404, { error: 'API route not found' });

  } catch (e) {
    console.error('Server error:', e);
    send(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => {
  console.log('');
  console.log('🍕 PizzaPOS Server đang chạy!');
  console.log(`   → http://localhost:${PORT}`);
  console.log(`   → Dữ liệu lưu tại: ${DB_FILE}`);
  console.log('   Nhấn Ctrl+C để dừng');
  console.log('');
});