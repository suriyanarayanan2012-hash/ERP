# Sahara Motors W.L.L. — Dual-Accounting & Vehicle Sales Workflow Specification
**Enterprise ERP Implementation & Technical Manual &bull; Kingdom of Bahrain**  
**Document Reference:** `SM-SPEC-2026-V2` &bull; **Currency:** BHD (Bahraini Dinar - 3 Decimals)  
**Target Organization:** Sahara Motors W.L.L. &bull; **Tax Authority:** National Bureau for Revenue (NBR)

---

## 1. Executive Summary & Business Context

Used-car dealerships in the **Kingdom of Bahrain** operate under distinct commercial and statutory requirements governed by the **National Bureau for Revenue (NBR)**. Specifically under **Article 46 of the Bahrain VAT Executive Regulations (Profit Margin Scheme for Eligible Used Goods)**, standard output VAT (10%) is levied exclusively upon the **profit margin** realized by the taxable person, rather than upon the gross selling price of the second-hand vehicle.

To satisfy both managerial reporting needs and strict statutory tax audit requirements, **Sahara Motors W.L.L.** requires a **Dual-Accounting Engine** fed by a **Single Data Entry Point**:

```
                                [ Single Vehicle Sale Entry ]
                                  (Recorded once in sale.html)
                                               │
                        ┌──────────────────────┴──────────────────────┐
                        ▼                                             ▼
           ┌─────────────────────────┐                   ┌─────────────────────────┐
           │       OUR ACCOUNT       │                   │  GOVERNMENT VAT ACCOUNT │
           │  (Internal Dealership)  │                   │     (Statutory NBR)     │
           ├─────────────────────────┤                   ├─────────────────────────┤
           │ • Actual Selling Price  │                   │ • Sold Price & Taxable  │
           │ • Owner Reserve / Cost  │                   │ • 10% Output VAT (NBR)  │
           │ • Workshop Prep Costs   │                   │ • Addition EX for Owner │
           │ • True Commercial Profit│                   │ • Statutory Tax Margin  │
           └─────────────────────────┘                   └─────────────────────────┘
                        │                                             │
                        ▼                                             ▼
           [ Consignor Settlement ]                      [ NBR Quarterly Return ]
           (Track Owner Liabilities)                     (Article 46 Margin Filing)
```

### Core Business Pillars
1. **Single Entry, Dual Ledgers:** A salesperson records a transaction once. The ERP automatically computes and dispatches two independent records:
   - **Our Account (`our_account_data`):** Reflects commercial reality (gross income, owner payout, repair expenses, true net profit).
   - **Government VAT Account (`gov_vat_data`):** Maintained strictly for NBR tax audit compliance based on declared profit margin.
2. **Strict Ledger Independence Rule:** The system **never** overwrites the internal net profit with the government declared profit margin. Both ledgers are maintained and reported independently.
3. **Dual Sales Workflows:**
   - **Park and Sale (Consignment Vehicle):** Vehicle belongs to an external owner. The ERP tracks reserve price, detailing deductions, and net payable.
   - **Own Vehicle Sale (Company Showroom Inventory):** Vehicle is owned by Sahara Motors W.L.L. Sourced from auctions or private sellers, capitalized into inventory asset.
4. **Isolated Cash Streams:**
   - **Vehicle Sales & Purchase Register**
   - **Consignor Owner Settlements**
   - **Showroom Operating Overheads (Fixed Monthly)**
   - **Imprest Petty Cash Register (Daily Fuel & Traffic Expenses)**

---

## 2. Dual Sales Scenarios Specification

```
PARK AND SALE (Consignment Car)               OWN VEHICLE SALE (Company Inventory)
┌──────────────────────────────────────┐      ┌──────────────────────────────────────┐
│ • Ownership: Third-Party Consignor   │      │ • Ownership: Sahara Motors W.L.L.    │
│ • Initial Stock Cost: BHD 0.000      │      │ • Purchase Cost: Capitalized Asset   │
│ • Agreed Owner Reserve: Tracked      │      │ • Sourcing: Trade-In / Auction / Cash│
│ • Prep Expenses: Detailing/Mechanical│      │ • Prep Expenses: Added to Landed Cost│
│ • Net Profit: Sold - Owner - Exp     │      │ • Net Profit: Sold - Purchase - Exp  │
│ • Liability: Consignor Settlement    │      │ • Liability: None (Asset Realization)│
│ • Document: Official Receipt Voucher │      │ • Document: Commercial Tax Invoice   │
└──────────────────────────────────────┘      └──────────────────────────────────────┘
```

### 2.1 Workflow A: Park and Sale (Consignment Car)
1. Register the vehicle owner/consignor as a **Seller** in `customer.html` (capturing Full Name, CPR/CR, Phone, and Seller Vehicle Documents), or proceed as a walk-in owner.
2. In `vehicle.html`, select **Source = Park and Sale**, then pick the registered Seller from **Select Existing Seller / Owner** (`#parkSaleCustomerSelect`) to auto-fill Consignor Name, CPR/CR, Contact Phone, `linked_customer_id`, and any linked Seller Lead's expected price/plate/mileage — or enter walk-in owner details manually alongside **Agreed Amount for Owner** (e.g. `5,700.000` BHD) and **Commission Agreement / Type / Value**.
3. Detailing, mechanical inspection, or bodywork charges are recorded.
4. Dealership agrees negotiated sale price with buyer (e.g. `6,100.000` BHD).
5. System computes:
   - Output VAT (10%) on profit margin under NBR Article 46 ($\text{Margin} / 1.10 \times 10\%$).
   - Pass-through Ownership Transfer Fee (Traffic Directorate).
   - Consignor Settlement liability.
6. Generates official **Bahrain Sales Receipt Voucher** (`56247-13.docx` layout) with `PARK AND SALE (CUSTOMER CAR)` designation.

### 2.2 Workflow B: Own Vehicle Sale (Company Showroom Stock)
1. Sahara Motors purchases vehicle from private individual, fleet, or auction.
2. Initial purchase cost is recorded in the Purchase Register and debited to Vehicle Inventory Asset.
3. Reconditioning and prep costs are capitalized into total landed cost.
4. Vehicle is listed with inventory status `AVAILABLE`.
5. Upon sale, commercial profit is computed: $\text{Gross Margin} = \text{Selling Price} - \text{Total Landed Cost}$.
6. Generates **Commercial Sales Tax Invoice** (`OWN VEHICLE SALE`).

---

## 3. Concrete Golden Example 1: Nissan Urvan (2022)

This example reproduces the exact transaction from audited receipt document **`56247-13 (1).docx`**.

### 3.1 Input Parameters

| Category | Input Field | Value | Notes |
| :--- | :--- | :--- | :--- |
| **Transaction** | Sale ID | `SALE-2026-0002` | System auto-generated |
| | Invoice Number | `INV-2026-00102` | Voucher: `REC-2026-00102` |
| | Sale Date | `2026-10-28` | Transaction date |
| | Sale Scenario | `Park and Sale` | Customer Consignment |
| **Buyer** | Name | Soft Touch Paper Products Factory | Commercial corporate buyer |
| | CR Number | `CR-12345678` | Commercial Registration |
| | Phone | `+973 1788 9900` | Buyer contact |
| **Vehicle** | Make & Model | Nissan Urvan, 2022 (White) | Commercial delivery van |
| | Plate / Registration | `330092` | Kingdom of Bahrain plate |
| | Chassis / VIN | `JN1TD2E26Z00330092` | Vehicle Identification Number |
| **Consignor** | Owner Name | Hassan Kanoo | Vehicle consignor |
| | Owner CPR | `780123456` | Consignor CPR |
| | Agreed Owner Reserve | **5,700.000 BHD** | Guaranteed payout to owner |
| **Financials** | Vehicle Sold Price | **6,100.000 BHD** | Negotiated base vehicle amount |
| | Taxable Margin | **150.000 BHD** | Declared service profit margin |
| | Output VAT (10%) | **15.000 BHD** | $150 \times 10\%$ (Preserved margin tax) |
| | Ownership Transfer Fee| **37.000 BHD** | General Directorate of Traffic fee |
| | Vehicle Prep Expenses | **45.000 BHD** | Detailing and oil service |
| | Advance Payment | **152.000 BHD** | Paid via Benefit |
| | Payment Mode | `Benefit` | Electronic Fund Transfer |

---

### 3.2 Mathematical Dispatch Engine Execution

When the agent clicks **"Save Transaction & Generate Invoices"**, the core mathematical engine executes:

#### 1. Invoiced Payable & Balance Due
$$\text{Total Contract Value} = \text{Sold Price} + \text{VAT (on margin)} + \text{Transfer Fee}$$
$$\text{Total Contract Value} = 6,100.000 + 15.000 + 37.000 = \mathbf{6,152.000\text{ BHD}}$$

$$\text{Remaining Balance Due} = \text{Total Contract Value} - \text{Advance Payment}$$
$$\text{Remaining Balance Due} = 6,152.000 - 152.000 = \mathbf{6,000.000\text{ BHD}}$$

> [!IMPORTANT]
> **Preservation of Taxable Margin:** Notice that VAT is **15.000 BHD** ($10\% \times 150.000\text{ BHD}$), NOT 610.000 BHD ($10\% \times 6,100.000\text{ BHD}$). Taxable amount and Output VAT are strictly preserved as separate statutory fields.

#### 2. Our Account (Internal Dealership Financials)
$$\text{Internal Net Profit} = \text{Sold Price} - \text{Agreed for Owner} - \text{Prep Expenses}$$
$$\text{Internal Net Profit} = 6,100.000 - 5,700.000 - 45.000 = \mathbf{355.000\text{ BHD}}$$
$$\text{Net Profit Incl. VAT} = 355.000 + 15.000 = \mathbf{370.000\text{ BHD}}$$

#### 3. Government VAT Account (NBR Return Ledger)
$$\text{Addition EX for Owner} = \text{Sold Price} - \text{Agreed for Owner} - \text{Taxable Margin}$$
$$\text{Addition EX for Owner} = 6,100.000 - 5,700.000 - 150.000 = \mathbf{250.000\text{ BHD}}$$
$$\text{Statutory Taxable Margin} = \mathbf{150.000\text{ BHD}}$$
$$\text{Output VAT (10%)} = \mathbf{15.000\text{ BHD}}$$
$$\text{Statutory Declared Profit (+VAT)} = 150.000 + 15.000 = \mathbf{165.000\text{ BHD}}$$

#### 4. Consignor Settlement Ledger
$$\text{Net Payable to Owner} = \mathbf{5,700.000\text{ BHD}}$$
$$\text{Paid to Date} = \mathbf{0.000\text{ BHD}}$$
$$\text{Balance Due to Consignor} = \mathbf{5,700.000\text{ BHD}}\quad(\text{Status: PENDING})$$

---

### 3.3 Side-by-Side Reconciliation Matrix

| Parameter | Our Account (Internal P&L) | Government VAT (NBR Return) | Reconciling Source |
| :--- | :---: | :---: | :--- |
| **Gross Sold Price** | 6,100.000 BHD | 6,100.000 BHD | Agreed contract sale price |
| **Agreed for Owner** | (5,700.000 BHD) | 5,700.000 BHD | Payable liability to Hassan Kanoo |
| **Vehicle Prep Expenses**| (45.000 BHD) | — | Internal workshop detailing charge |
| **Taxable Service Margin**| — | **150.000 BHD** | Declared service margin under Article 46 |
| **Output VAT (10%)** | 15.000 BHD | **15.000 BHD** | Statutory output tax payable to NBR |
| **Ownership Transfer Fee**| 37.000 BHD | 37.000 BHD | Traffic Directorate pass-through |
| **Addition EX for Owner**| — | **250.000 BHD** | $6,100 - 5,700 - 150 = 250\text{ BHD}$ |
| **Total Invoiced to Buyer**| **6,152.000 BHD** | **6,152.000 BHD** | Amount payable by Soft Touch |
| **Advance Received** | 152.000 BHD | 152.000 BHD | Paid via Benefit |
| **Balance Payment Due** | **6,000.000 BHD** | **6,000.000 BHD** | Outstanding buyer receivable |
| **Recognized Net Profit** | **355.000 BHD** | **150.000 BHD** | True Commercial (355) vs Tax Margin (150) |

---

### 3.4 Official Bahrain Receipt Document Layout (`56247-13.docx`)

The system renders the official widescreen voucher below:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 SAHARA MOTORS W.L.L.                                   │
│            Commercial Registration No: 123456-1 • Kingdom of Bahrain                   │
│            Tel: +973 1700 0000 • Email: sales@saharamotors.bh                          │
│────────────────────────────────────────────────────────────────────────────────────────│
│ RECEIPT VOUCHER / SALES CONTRACT                           Voucher No: REC-2026-00102  │
│ Date: 28/10/2026 • Mode: Benefit                           Status: Partially Paid      │
│ Transaction Mode: [ PARK AND SALE (CUSTOMER CAR) ]                                     │
│────────────────────────────────────────────────────────────────────────────────────────│
│ BUYER INFORMATION:                                                                     │
│ Name: Soft Touch Paper Products Factory        CPR/CR No: CR-12345678                  │
│ Contact Phone: +973 1788 9900                  Address: Manama, Kingdom of Bahrain     │
│────────────────────────────────────────────────────────────────────────────────────────│
│ VEHICLE SPECIFICATIONS:                                                                │
│ Make & Model: Nissan Urvan, 2022               Plate / Reg No: 330092                  │
│ Chassis / VIN: JN1TD2E26Z00330092              Color: White                            │
│────────────────────────────────────────────────────────────────────────────────────────│
│ FINANCIAL BREAKDOWN & PARTICULARS:                                                     │
│ 1. Vehicle Agreed Sold Amount ........................................... 6,100.000 BHD│
│ 2. Taxable Service Margin (NBR Article 46 Margin Scheme) ................. (150.000 BHD│
│ 3. Value Added Tax (VAT 10% on Margin) .................................... 15.000 BHD│
│ 4. Ownership Transfer & Traffic Fees ...................................... 37.000 BHD│
│────────────────────────────────────────────────────────────────────────────────────────│
│ TOTAL CONTRACT VALUE INCLUDING VAT ..................................... 6,152.000 BHD│
│ Less: Advance Payment Received (Benefit) ................................. 152.000 BHD│
│────────────────────────────────────────────────────────────────────────────────────────│
│ REMAINING BALANCE PAYMENT DUE .......................................... 6,000.000 BHD│
│────────────────────────────────────────────────────────────────────────────────────────│
│ TERMS & CONDITIONS:                                                                    │
│ 1. Vehicle sold in "as-is, where-is" condition following comprehensive inspection.      │
│ 2. Ownership title deed is released upon 100% receipt of remaining balance due.        │
│                                                                                        │
│ Buyer Signature: _______________________      Authorized Signatory: __________________ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Concrete Golden Example 2: Toyota Corolla (25/10/2026)

This benchmark replicates the first row comparison of client spreadsheets **`FOR OUR PUR.xlsx`** and **`FOR GOV VAT PUR.xlsx`**.

### 4.1 Comparative Calculation Walkthrough

- **Gross Sold Price:** 7,000.000 BHD
- **Agreed Amount for Owner:** 6,500.000 BHD (Consignor: Tariq Mahmood)
- **Direct Prep Expenses:** 31.000 BHD (Showroom detailing & buffing)
- **Taxable Margin:** 150.000 BHD
- **Output VAT (10%):** 15.000 BHD
- **Transfer Fee:** 35.000 BHD
- **Total Invoiced:** 7,050.000 BHD

```
OUR ACCOUNT (Internal P&L):
    Sold Price ....................   7,000.000 BHD
    Less: For Owner ..............  (6,500.000 BHD)
    Less: Prep Expenses ..........     (31.000 BHD)
    ───────────────────────────────────────────────
    Internal Net Profit ..........     504.000 BHD  <── Exact match to FOR OUR PUR.xlsx
    Net Profit Incl. VAT .........     519.000 BHD

GOVERNMENT VAT ACCOUNT (Statutory Return):
    Sold Price ....................   7,000.000 BHD
    Agreed for Owner .............   6,500.000 BHD
    Taxable Service Margin .......     150.000 BHD
    Output VAT (10%) .............      15.000 BHD
    Addition EX for Owner ........     350.000 BHD  <── [7,000 - 6,500 - 150 = 350 BHD]
    ───────────────────────────────────────────────
    Statutory Net Profit .........     150.000 BHD  <── Exact match to FOR GOV VAT PUR.xlsx
    Statutory Profit Incl. VAT ...     165.000 BHD
```

---

## 5. System Data Schemas & LocalStorage Architecture

```
LOCALSTORAGE REPOSITORY
├── sale_data ................ Unified master sales history with status and invoice tags
├── our_account_data ......... Internal commercial ledger (Revenue, Owner, Exp, Net Profit)
├── gov_vat_data ............. Statutory NBR ledger (Taxable, VAT 10%, Addition EX)
├── owner_settlement_data .... Consignor payables ledger (Agreed Reserve, Paid, Balance Due)
├── petty_cash_data .......... Running till cash in/out register (Daily Fuel, Inspections)
└── business_expense_data .... Showroom monthly overheads (Rent, Salaries, EWA, LMRA)
```

### Schema Field Definitions

```typescript
interface MasterSaleRecord {
    sale_id: string;               // e.g. "SALE-2026-0002"
    invoice_number: string;        // e.g. "INV-2026-00102"
    sale_date: string;             // ISO Date "2026-10-28"
    sale_type: "park_and_sale" | "own_vehicle_sale";
    vehicle_stock_no: string;      // e.g. "STK-NIS-2202"
    vehicle_reg_no: string;        // e.g. "330092"
    vehicle_details: string;       // e.g. "Nissan Urvan 2022 (White)"
    customer_name: string;         // Buyer name
    customer_cpr: string;          // Buyer CPR / CR
    customer_phone: string;        // Buyer contact
    sold_price: number;            // Gross selling amount (BHD)
    taxable_amount: number;        // Preserved taxable margin (BHD)
    vat_amount: number;            // 10% VAT on margin (BHD)
    ownership_transfer_fee: number;// Traffic Directorate fee (BHD)
    total_amount: number;          // Sold + VAT + Transfer (BHD)
    advance_received: number;      // Paid deposit (BHD)
    balance_due: number;           // Remaining due (BHD)
    for_owner?: number;            // Consignor payout (Park & Sale)
    owner_name?: string;           // Consignor name
    purchase_price?: number;       // Showroom purchase cost (Own Sale)
    vehicle_expenses: number;      // Direct prep charges (BHD)
    profit: number;                // Internal net profit (BHD)
    payment_mode: string;          // "Benefit" | "Cash" | "Bank"
    status: "completed" | "pending" | "cancelled";
}

interface OurAccountEntry {
    entry_id: string;              // "OUR-SALE-2026-0002"
    sale_id: string;
    invoice_number: string;
    date: string;
    sale_type: string;
    vehicle_details: string;
    vehicle_reg_no: string;
    buyer_name: string;
    sold_price: number;
    for_owner: number;
    purchase_price: number;
    expenses: number;
    net_profit: number;            // Sold - Cost/Owner - Exp
    net_profit_incl_vat: number;   // Net Profit + VAT
    payment_mode: string;
}

interface GovVatEntry {
    entry_id: string;              // "VAT-SALE-2026-0002"
    sale_id: string;
    invoice_number: string;
    date: string;
    vehicle_details: string;
    vehicle_reg_no: string;
    buyer_name: string;
    sold_price: number;
    for_owner: number;
    taxable_amount: number;        // Baseline Margin
    vat_rate: 10;
    vat_amount: number;            // Taxable * 10%
    transfer_fee: number;
    total_amount: number;
    expenses: number;
    addition_ex: number;           // Sold - For Owner - Taxable
    net_profit: number;            // Statutory Margin (150)
    net_profit_incl_vat: number;   // Statutory Margin + VAT (165)
}

interface OwnerSettlementEntry {
    settlement_id: string;         // "SETTLE-SALE-2026-0002"
    sale_id: string;
    invoice_number: string;
    owner_name: string;
    owner_cpr: string;
    owner_phone: string;
    vehicle_details: string;
    vehicle_reg_no: string;
    agreed_amount: number;         // Reserve price (BHD)
    expenses_deducted: number;     // Workshop charges deducted (BHD)
    net_payable: number;           // Net payout owed to consignor (BHD)
    amount_paid: number;           // Disbursed so far (BHD)
    balance_due: number;           // Remaining liability (BHD)
    settlement_status: "Pending" | "Partial" | "Settled";
}
```

---

## 6. Showroom Overheads & Petty Cash System

Derived directly from **`SEPTEMBER (2).xlsx`** and **`SEPTEMBER (3).xlsx`**.

### 6.1 Showroom Operating Overheads (Monthly Fixed)
Located under **Tab 4** of [`accounting-dashboard.html`](file:///r:/ClientProject/ERP_1/erp/accounting-dashboard.html):

| Expense Item | Monthly Amount | Allocation / Category | Source Reference |
| :--- | :---: | :--- | :--- |
| **Showroom Rent** | 400.000 BHD | Facility commercial lease | `SEPTEMBER (2).xlsx` Sheet 2 |
| **Staff Salaries** | 570.000 BHD | Shine: 220 &bull; Tayyib: 170 &bull; Aravind: 180 | `SEPTEMBER (2).xlsx` Sheet 2 |
| **Tamkeen Support** | 150.000 BHD | Government agent labour subsidies | `SEPTEMBER (2).xlsx` Sheet 2 |
| **EWA Utility Bill** | 143.650 BHD | Electricity & Water Authority | `SEPTEMBER (2).xlsx` Sheet 2 |
| **LMRA Monthly Fees**| 30.000 BHD | Labour Market Regulatory Authority | `SEPTEMBER (2).xlsx` Sheet 2 |
| **Total Monthly Overheads** | **1,293.650 BHD** | **Showroom Fixed Operating Costs** | Verified |

### 6.2 Petty Cash Imprest Till Register
Maintained independently from vehicle transactions (`petty_cash_data`):
- **Cash Inflows:** Bank withdrawals to replenish showroom till.
- **Cash Outflows:** Daily micro-disbursements:
  - Vehicle test-drive fuel and petrol top-ups.
  - Traffic inspection stickers and deed stamp charges.
  - Office stationery, receipt voucher books, and refreshments.
- **Real-Time Running Balance:** System recalibrates `running_balance` after every entry.

---

## 7. File Map & Verification Procedures

### 7.1 Primary System Files

1. **[`sale.html`](file:///r:/ClientProject/ERP_1/erp/sale.html):**
   - Vehicle sales form with Park & Sale vs Own Vehicle switcher.
   - Live dual preview cards.
   - Quick **`⚡ Fill Nissan Urvan (Docx Sample)`** button.
2. **[`accounting-dashboard.html`](file:///r:/ClientProject/ERP_1/erp/accounting-dashboard.html):**
   - 4-tab command hub: Our Account, Government VAT, Consignor Settlements, Petty Cash & Overheads.
   - Side-by-side reconciliation comparator modal.
   - Payout modal for car owners.
3. **[`tables/sale-tables.html`](file:///r:/ClientProject/ERP_1/erp/tables/sale-tables.html):**
   - Sales register with 15 Bahrain columns, scenario badges, and **Receipt** button.
4. **[`assets/js/erp-core.js`](file:///r:/ClientProject/ERP_1/erp/assets/js/erp-core.js):**
   - Core accounting engine (`SaharaERP.createVehicleSale`).
   - Widescreen Bahrain receipt modal (`SaharaERP.showSaleReceiptModal`).
   - Audited demo data seeder (`seedDualAccountingDemoData`).

### 7.2 Step-by-Step User Verification Guide

```bash
# Verify JavaScript Syntax across all modified system files
node scratch/test_js_syntax.js

# Execute End-to-End Dual Accounting Integration Test
node scratch/test_dual_accounting_workflow.js
```

1. **Test Form Entry:** Open [`sale.html`](file:///r:/ClientProject/ERP_1/erp/sale.html) in your browser. Click **"⚡ Fill Nissan Urvan (Docx Sample)"** and click **Save**.
2. **Test Receipt Modal:** Click **"Print Official Receipt"** in the confirmation alert to view the voucher matching `56247-13.docx`.
3. **Test Ledgers:** Open [`accounting-dashboard.html`](file:///r:/ClientProject/ERP_1/erp/accounting-dashboard.html) to see the Nissan Urvan under **Tab 1** (Our Account: 355 BHD profit), **Tab 2** (Gov VAT: 150 BHD margin + 250 BHD Addition EX), and **Tab 3** (Consignor settlement).
