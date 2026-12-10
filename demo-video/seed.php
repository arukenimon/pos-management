<?php

// This fixture can ONLY run against the disposable video database.
$root = realpath(__DIR__.'/..');
$runtime = realpath(__DIR__.'/.runtime');
$db = realpath(getenv('DB_DATABASE') ?: '');
if (getenv('APP_ENV') !== 'testing' || !$runtime || !$db || dirname($db) !== $runtime || basename($db) !== 'demo.sqlite' || getenv('DB_CONNECTION') !== 'sqlite') {
    throw new RuntimeException('Refusing to seed anything except demo-video/.runtime/demo.sqlite.');
}
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\{User,Shop,Product,ProductVariant,Inventory,Order,OrderItem,StockMovement,Attribute,AttributeValue};
use Illuminate\Support\Facades\DB;

$shop = Shop::create(['name'=>'Market Lane · Demo', 'slug'=>'market-lane-demo', 'currency'=>'PHP', 'low_stock_threshold'=>5, 'receipt_footer'=>'Thank you for shopping with Market Lane!', 'payment_methods'=>['cash','card']]);
app()->instance('current_shop', $shop);
$owner = User::factory()->create(['name'=>'Alex Santos','email'=>'demo-owner@example.test','password'=>'DemoVideo123!','role'=>'admin']);
$shop->members()->attach($owner->id,['role'=>'owner']);
foreach (['Mia Reyes'=>'manager','Leo Cruz'=>'cashier'] as $name=>$role) {
    $user=User::factory()->create(['name'=>$name,'email'=>strtolower(str_replace(' ','.',$name)).'@example.test','role'=>'admin']);
    $shop->members()->attach($user->id,['role'=>$role]);
}
$catalog = [
    ['Iced Coffee',85,38,'#ad80ff','cup',['Small','Medium','Large']],
    ['Milk Tea',95,42,'#f2a1c2','cup',['Original','Chocolate']],
    ['Bottled Water',25,10,'#57d1ee','bottle',['500 ml']],
    ['Sea Salt Chips',45,22,'#e9be68','bag',['Classic']],
    ['Chocolate Bar',50,24,'#b69378','bar',['Original']],
    ['Club Sandwich',85,40,'#86cc9b','sandwich',['Regular']],
    ['Cold Brew',110,48,'#c79f7a','bottle',['250 ml']],
    ['Butter Croissant',65,28,'#e8ba80','bread',['Fresh']],
    ['Matcha Latte',120,50,'#90c5a0','cup',['Regular']],
    ['Granola',160,80,'#e6b76b','bag',['250 g']],
    ['Oat Cookies',75,32,'#d6a779','bar',['6 pack']],
    ['Orange Juice',60,26,'#efb66b','bottle',['300 ml']],
];
$variants=[];
$size=Attribute::create(['shop_id'=>$shop->id,'name'=>'Size']);
function illustration($color,$kind) {
    $shapes=[
        'cup'=>'<path d="M79 70h82l-9 100H88z" fill="COLOR"/><path d="M75 66h90v13H75z" fill="#d8d9eb"/><path d="M133 31l-7 35" stroke="#e7defd" stroke-width="6"/><path d="M96 100h48v32H96z" fill="#ffffff" opacity=".24"/>',
        'bottle'=>'<path d="M107 44h26v30l20 22v77H87V96l20-22z" fill="COLOR"/><rect x="104" y="36" width="32" height="16" rx="5" fill="#e2e3f1"/><path d="M87 110h66v36H87z" fill="#ffffff" opacity=".3"/>',
        'bag'=>'<path d="M80 49h80l-6 20 9 106H77l9-106z" fill="COLOR"/><path d="M86 56h68M84 166h72" stroke="#fff" stroke-opacity=".4" stroke-width="4"/><circle cx="120" cy="111" r="24" fill="#fff" opacity=".25"/>',
        'bar'=>'<rect x="69" y="66" width="102" height="92" rx="8" fill="COLOR"/><path d="M78 78h84v68H78z" fill="#fff" opacity=".16"/><path d="M106 78v68m28-68v68m-56-34h84" stroke="#080f21" stroke-opacity=".25" stroke-width="4"/>',
        'sandwich'=>'<path d="M61 153l59-89 59 89z" fill="#edc28d"/><path d="M71 146l49-70 49 70z" fill="COLOR"/><path d="M81 135l39-56 39 56z" fill="#f4ddb4"/>',
        'bread'=>'<path d="M63 130q-3-47 35-48 22-29 44 0 37 0 36 48l-24 22-34-11-34 11z" fill="COLOR"/><path d="M102 88l-8 48m44-48 8 48m-26-61v63" stroke="#fff" stroke-opacity=".26" stroke-width="7"/>',
    ];
    $body=str_replace('COLOR',$color,$shapes[$kind]);
    $svg='<svg xmlns="http://www.w3.org/2000/svg" width="240" height="210" viewBox="0 0 240 210"><rect width="240" height="210" fill="#17213c"/><ellipse cx="120" cy="178" rx="62" ry="10" fill="#080f21" opacity=".4"/>'.$body.'</svg>';
    return 'data:image/svg+xml;base64,'.base64_encode($svg);
}
foreach ($catalog as $i=>$row) {
    [$name,$price,$cost,$color,$kind,$sizes]=$row;
    $p=Product::withoutEvents(fn()=>Product::create(['shop_id'=>$shop->id,'name'=>$name,'status'=>'active','description'=>'Fictional product for the isolated TindaHub video demonstration.','images'=>[illustration($color,$kind)]]));
    foreach ($sizes as $j=>$label) {
        $v=ProductVariant::create(['product_id'=>$p->id,'sku'=>sprintf('ML-%03d-%d',$i+1,$j+1),'price'=>$price+$j*10]);
        $av=AttributeValue::firstOrCreate(['attribute_id'=>$size->id,'value'=>$label]);
        $v->attributeValues()->attach($av->id);
        $inv=Inventory::create(['shop_id'=>$shop->id,'product_variant_id'=>$v->id,'quantity'=>1000,'cost_price'=>$cost]);
        StockMovement::create(['shop_id'=>$shop->id,'product_variant_id'=>$v->id,'inventory_id'=>$inv->id,'type'=>'purchase','quantity'=>1000,'note'=>'Demo opening stock','performed_by'=>$owner->id]);
        $variants[]=[$v,$inv,$cost];
    }
}
// Deterministic, varied real order rows. All dashboard numbers are derived by the app.
DB::transaction(function() use ($shop,$owner,$variants) {
    for ($day=89;$day>=0;$day--) {
        $count=5+(($day*7)%13);
        for ($n=0;$n<$count;$n++) {
            $time=now()->subDays($day)->setTime(8+($n%11),($n*13)%60);
            if ($time->isFuture()) $time=now()->subMinutes($n+2);
            $lines=[];$total=0;
            for($k=0;$k<2+($n%2);$k++) {
                [$v,$inv,$cost]=$variants[($day*3+$n*5+$k*2)%count($variants)];
                $qty=1+(($day+$n+$k)%3);$sub=$qty*$v->price;$total+=$sub;
                $lines[]=[$v,$inv,$cost,$qty,$sub];
            }
            $cash=ceil($total/100)*100;
            $order=new Order(['shop_id'=>$shop->id,'cashier_id'=>$owner->id,'total'=>$total,'payment_method'=>$n%4===0?'card':'cash','cash_received'=>$n%4===0?null:$cash,'change_given'=>$n%4===0?null:$cash-$total]);
            $order->created_at=$time;$order->updated_at=$time;$order->save();
            foreach($lines as [$v,$inv,$cost,$qty,$sub]) {
                $item=new OrderItem(['order_id'=>$order->id,'product_variant_id'=>$v->id,'quantity'=>$qty,'unit_price'=>$v->price,'subtotal'=>$sub,'cost_price'=>$cost]);
                $item->created_at=$time;$item->updated_at=$time;$item->save();
                $inv->decrement('quantity',$qty);
                $mv=new StockMovement(['shop_id'=>$shop->id,'product_variant_id'=>$v->id,'inventory_id'=>$inv->id,'type'=>'sale','quantity'=>-$qty,'reference_type'=>Order::class,'reference_id'=>$order->id,'performed_by'=>$owner->id]);
                $mv->created_at=$time;$mv->updated_at=$time;$mv->save();
            }
        }
    }
});
// A factual stock alert for the demonstration, separate from checkout products.
$low=$variants[count($variants)-1];$low[1]->refresh();$adjustment=4-$low[1]->quantity;$low[1]->update(['quantity'=>4]);
StockMovement::create(['shop_id'=>$shop->id,'product_variant_id'=>$low[0]->id,'inventory_id'=>$low[1]->id,'type'=>'adjustment','quantity'=>$adjustment,'note'=>'Demo stock count adjustment','performed_by'=>$owner->id]);
file_put_contents(__DIR__.'/.runtime/baseline.json',json_encode(['orders'=>Order::count(),'stock'=>Inventory::query()->pluck('quantity','product_variant_id')->all()],JSON_PRETTY_PRINT));
echo "Seeded isolated Market Lane demo: ".Order::count()." orders, ".Product::count()." products.\n";
