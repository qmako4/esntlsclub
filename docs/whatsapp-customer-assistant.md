# ESNTLS CLUB WhatsApp customer assistant

This worker adds a review-only WhatsApp customer-service workflow to the existing ESNTLS Club Cloudflare Worker.

## Live endpoints

- Webhook: `https://esntls-r2.qmako41212.workers.dev/whatsapp-assistant/webhook`
- Review dashboard: `https://esntlsclub.com/admin.html`, then **WhatsApp assistant**

Incoming messages create a draft suggestion in R2. The worker never sends a customer message automatically. A reply must be edited or accepted in the dashboard and then sent using a second, explicit confirmation.

## Cloudflare secrets

Add these as encrypted secrets to the `esntls-r2` Worker. They are intentionally not in `wrangler.jsonc` or the browser:

```text
META_APP_SECRET=...
WHATSAPP_VERIFY_TOKEN=...
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
```

`OPENAI_API_KEY` is already stored as a Worker secret. Shopify uses the existing `SHOPIFY_ADMIN_ACCESS_TOKEN` and `SHOPIFY_STORE_DOMAIN` configuration. The assistant reads product delivery rules from the ESNTLS `products.json` catalogue and uses Shopify Admin GraphQL for live price, variant, stock and order lookups.

## Meta steps that must be completed by the owner

1. Sign in at [Meta for Developers](https://developers.facebook.com/apps/) with the Facebook account and Business portfolio that originally created **ESNTLS CLUB Customer Assistant**. Check **My Apps**, the account switcher and Business settings. If it is not present there, it is usually under a different Meta login or Business portfolio, or it was deleted; the repository cannot recover an app that Meta does not expose to the signed-in account.
2. Before changing the phone number, open the WhatsApp product settings and check whether **WhatsApp Coexistence** is offered for this Business Account and region. Do not remove the number, disconnect the existing WhatsApp Business mobile app, or migrate the number unless the owner explicitly approves that change. Coexistence eligibility is controlled by Meta and cannot be verified from code.
3. In the correct app, add or open the WhatsApp product and identify the WhatsApp Business Account, phone number ID and a long-lived/system-user access token with the minimum permissions required for receiving and sending WhatsApp messages.
4. Copy the app secret into `META_APP_SECRET`, create a private random value for `WHATSAPP_VERIFY_TOKEN`, and add the phone number ID and token to Cloudflare secrets.
5. Configure the app webhook callback URL as the live webhook URL above, use the same verify token, and subscribe to the `messages` field. Complete Meta's app/business verification or template approval requirements if Meta requests them.
6. Test with the owner's own WhatsApp number only. Confirm that the event appears in the dashboard, edit the draft, approve it, and use the separate **Send approved reply** action. Do not test by sending to a real customer.

## Safety behavior

- Signature verification rejects unsigned or invalid Meta POST requests.
- WhatsApp message IDs are used as R2 deduplication keys.
- Automatic reply mode is disabled in configuration and is not exposed as a dashboard toggle.
- Customer phone numbers remain in the private R2 record; the dashboard only receives a masked display value.
- Order context sent to OpenAI contains item, payment, fulfillment and tracking facts, not customer addresses or email addresses.
- A reply cannot be sent unless it has an approval timestamp and the dashboard action includes an explicit confirmation.
