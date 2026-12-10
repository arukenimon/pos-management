<?php
$runtime=realpath(__DIR__.'/.runtime');$database=realpath(getenv('DB_DATABASE')?:'');
if(getenv('APP_ENV')!=='testing'||getenv('DB_CONNECTION')!=='sqlite'||!$database||dirname($database)!==$runtime||basename($database)!=='demo.sqlite')throw new RuntimeException('The video verifier requires its isolated database.');
require __DIR__.'/../vendor/autoload.php';$app=require __DIR__.'/../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$shop=App\Models\Shop::where('slug','market-lane-demo')->firstOrFail();app()->instance('current_shop',$shop);
$order=App\Models\Order::with('items.variant.product')->latest('id')->firstOrFail();
if((float)$order->total!==140.0||(float)$order->cash_received!==200.0||(float)$order->change_given!==60.0||$order->payment_method!=='cash'||$order->status!=='completed')throw new RuntimeException('The checkout did not persist the expected payment.');
$names=$order->items->pluck('variant.product.name')->sort()->values()->all();
if($names!==['Iced Coffee','Sea Salt Chips'])throw new RuntimeException('Unexpected checkout items.');
$report=['orderId'=>$order->id,'total'=>(float)$order->total,'cashReceived'=>(float)$order->cash_received,'change'=>(float)$order->change_given,'status'=>$order->status,'items'=>$names,'databaseIsolated'=>true];
foreach($order->items as $item) {
    $movement=App\Models\StockMovement::where('reference_type',App\Models\Order::class)->where('reference_id',$order->id)->where('product_variant_id',$item->product_variant_id)->sum('quantity');
    $ledger=App\Models\StockMovement::where('product_variant_id',$item->product_variant_id)->sum('quantity');
    $stock=App\Models\Inventory::where('product_variant_id',$item->product_variant_id)->sum('quantity');
    if((int)$movement!==-$item->quantity||(int)$stock!==(int)$ledger)throw new RuntimeException('Sale movement and inventory ledger do not agree.');
}
$report['stockLedgerVerified']=true;
$baselineFile=$runtime.'/baseline.json';
if(is_file($baselineFile)) {
    $baseline=json_decode(file_get_contents($baselineFile),true);
    if(App\Models\Order::count()!==$baseline['orders']+1)throw new RuntimeException('Unexpected number of new orders.');
    foreach($order->items as $item) {
        $after=App\Models\Inventory::where('product_variant_id',$item->product_variant_id)->sum('quantity');
        if((int)$after!==(int)$baseline['stock'][$item->product_variant_id]-$item->quantity)throw new RuntimeException('The sold inventory did not decrement correctly.');
    }
    $report['inventoryDecrementsVerified']=true;
}
file_put_contents($runtime.'/sale-verification.json',json_encode($report,JSON_PRETTY_PRINT));echo 'Persisted checkout verified: PHP 140 total, PHP 200 cash, PHP 60 change.'.PHP_EOL;
