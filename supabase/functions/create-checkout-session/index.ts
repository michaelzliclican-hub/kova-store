// Supabase Edge Function: create-checkout-session
// Deploy with: supabase functions deploy create-checkout-session
// Required secrets: STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import Stripe from 'https://esm.sh/stripe@17.4.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
const FLAT_SHIPPING_CENTS = 1200;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!stripeKey || !supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing required server environment secrets.');
    }

    const stripe = new Stripe(stripeKey, { apiVersion: '2024-12-18.acacia' });
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { customerEmail, shippingAddress, items, successUrl, cancelUrl } = await req.json();

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Cart is empty.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const variantIds = items.map((i: { variantId: string }) => i.variantId);
    const { data: variants, error: varErr } = await supabase
      .from('product_variants')
      .select('id, sku, size, color_name, price_cents, stock_quantity, products(name)')
      .in('id', variantIds);

    if (varErr || !variants) throw new Error(varErr?.message ?? 'Failed to fetch variants.');

    let subtotalCents = 0;
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    const orderItemsPayload: Array<{
      variant_id: string;
      product_name: string;
      variant_label: string;
      unit_price_cents: number;
      quantity: number;
    }> = [];

    for (const reqItem of items) {
      const variant = variants.find((v: any) => v.id === reqItem.variantId);
      if (!variant) throw new Error(`Variant not found: ${reqItem.variantId}`);
      if (variant.stock_quantity < reqItem.quantity) {
        throw new Error(`Insufficient stock for SKU ${variant.sku}`);
      }

      const productName = (variant as any).products?.name ?? 'Product';
      const variantLabel = `${variant.color_name} / ${variant.size}`;
      subtotalCents += variant.price_cents * reqItem.quantity;

      lineItems.push({
        quantity: reqItem.quantity,
        price_data: {
          currency: 'usd',
          unit_amount: variant.price_cents,
          product_data: {
            name: `${productName} (${variantLabel})`,
          },
        },
      });

      orderItemsPayload.push({
        variant_id: variant.id,
        product_name: productName,
        variant_label: variantLabel,
        unit_price_cents: variant.price_cents,
        quantity: reqItem.quantity,
      });
    }

    const shippingCents =
      subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
    if (shippingCents > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: shippingCents,
          product_data: { name: 'Standard Tracked Shipping' },
        },
      });
    }

    const orderNumber = `KOVA-${Math.floor(10000 + Math.random() * 89999)}`;
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_email: customerEmail,
        status: 'pending',
        subtotal_cents: subtotalCents,
        shipping_cents: shippingCents,
        total_cents: subtotalCents + shippingCents,
        shipping_address: shippingAddress,
      })
      .select()
      .single();

    if (orderErr || !order) throw new Error(orderErr?.message ?? 'Failed to create order.');

    await supabase.from('order_items').insert(
      orderItemsPayload.map((item) => ({ ...item, order_id: order.id }))
    );

    const resolvedSuccessUrl = String(successUrl).replace('{ORDER_ID}', order.id);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail,
      line_items: lineItems,
      success_url: resolvedSuccessUrl,
      cancel_url: cancelUrl,
      metadata: { order_id: order.id },
    });

    await supabase
      .from('orders')
      .update({ stripe_session_id: session.id })
      .eq('id', order.id);

    return new Response(JSON.stringify({ checkoutUrl: session.url, orderId: order.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
