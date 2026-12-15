<?php

namespace Database\Seeders;

use App\Models\Customer;
use Illuminate\Database\Seeder;

class CustomerSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Seeds exactly 10 genuine Bahrain customer records.
     */
    public function run(): void
    {
        $customers = [
            [
                'customer_code' => 'CUST-1001',
                'full_name' => 'Mohammed Al-Khalifa',
                'cpr' => '910412345',
                'phone' => '+973 3922 4466',
                'secondary_phone' => '+973 1722 4466',
                'email' => 'm.khalifa@gmail.com',
                'nationality' => 'Bahraini',
                'address' => 'Villa 44, Road 2201, Riffa Views, Block 922',
            ],
            [
                'customer_code' => 'CUST-1002',
                'full_name' => 'Ali Salman Al-Doseri',
                'cpr' => '870932145',
                'phone' => '+973 3655 8899',
                'secondary_phone' => null,
                'email' => 'ali.salman@outlook.com',
                'nationality' => 'Bahraini',
                'address' => 'Building 12, Road 401, Saar, Block 525',
            ],
            [
                'customer_code' => 'CUST-1003',
                'full_name' => 'Gulf Logistics & Transport W.L.L',
                'cpr' => '88123-1',
                'phone' => '+973 1744 5566',
                'secondary_phone' => '+973 1744 5577',
                'email' => 'fleet@gulflogistics.bh',
                'nationality' => 'Bahraini',
                'address' => 'Gate 4, Hidd Industrial Area, Block 115',
            ],
            [
                'customer_code' => 'CUST-1004',
                'full_name' => 'Rashid Buhamood',
                'cpr' => '830155432',
                'phone' => '+973 3344 7788',
                'secondary_phone' => null,
                'email' => 'r.buhamood@yahoo.com',
                'nationality' => 'Bahraini',
                'address' => 'House 512, Road 1802, Muharraq, Block 218',
            ],
            [
                'customer_code' => 'CUST-1005',
                'full_name' => 'Tariq Al-Alawi',
                'cpr' => '890477654',
                'phone' => '+973 3977 1100',
                'secondary_phone' => null,
                'email' => 'tariq.alawi@gmail.com',
                'nationality' => 'Bahraini',
                'address' => 'Flat 21, Building 88, Tubli, Block 711',
            ],
            [
                'customer_code' => 'CUST-1006',
                'full_name' => 'Fatima Al-Zayani',
                'cpr' => '940822119',
                'phone' => '+973 3811 2233',
                'secondary_phone' => null,
                'email' => 'fatima.zayani@hotmail.com',
                'nationality' => 'Bahraini',
                'address' => 'Villa 108, Road 3314, Amwaj Islands, Block 257',
            ],
            [
                'customer_code' => 'CUST-1007',
                'full_name' => 'Hassan Ebrahim Al-Majed',
                'cpr' => '851144987',
                'phone' => '+973 3966 3322',
                'secondary_phone' => '+973 1777 8899',
                'email' => 'hassan.almajed@gmail.com',
                'nationality' => 'Bahraini',
                'address' => 'Building 450, Government Avenue, Manama, Block 304',
            ],
            [
                'customer_code' => 'CUST-1008',
                'full_name' => 'Ahmed Mansoor Al-Aali',
                'cpr' => '820366541',
                'phone' => '+973 3322 9988',
                'secondary_phone' => null,
                'email' => 'ahmed.alaali@aali-group.com',
                'nationality' => 'Bahraini',
                'address' => 'Aali Highway, Complex 732, Block 732',
            ],
            [
                'customer_code' => 'CUST-1009',
                'full_name' => 'Noor Khalid Al-Sabah',
                'cpr' => '960255312',
                'phone' => '+973 3988 7766',
                'secondary_phone' => null,
                'email' => 'noor.sabah@gmail.com',
                'nationality' => 'Bahraini',
                'address' => 'Villa 19, Road 1205, Janabiyah, Block 571',
            ],
            [
                'customer_code' => 'CUST-1010',
                'full_name' => 'Yousif Abdulrahman Kanoo',
                'cpr' => '791044823',
                'phone' => '+973 3600 4455',
                'secondary_phone' => '+973 1726 1122',
                'email' => 'yousif.kanoo@kanoogroup.com',
                'nationality' => 'Bahraini',
                'address' => 'Kanoo Tower, Diplomatic Area, Manama, Block 317',
            ],
        ];

        foreach ($customers as $c) {
            Customer::updateOrCreate(
                ['customer_code' => $c['customer_code']],
                $c
            );
        }
    }
}
