# Contact form: Contact Form 7 setup

The form on ndratris.com (`#contact`) sends to **Contact Form 7's REST API** on the headless WordPress at `cms.ndratris.com`. CF7 then emails you. Until this is set up, the form opens the visitor's email app with the message pre-filled, so nothing is lost.

## 1. Create the form in WordPress

1. Install **Contact Form 7** on `cms.ndratris.com`.
2. Go to **Contact → Add New**, name it "ndratris contact", and paste this into the **Form** tab:

```
[text* your-name maxlength:120]
[email* your-email maxlength:160]
[text your-company maxlength:120]
[select your-service "Project delivery & PM" "WordPress or WooCommerce build" "Website migration" "Maintenance & performance" "A full-time or contract role" "Something else"]
[textarea* your-message maxlength:4000]
[submit "Send message"]
```

The field names must stay exactly as written. The site's form uses the same names.

3. In the **Mail** tab:
   - **To:** your inbox
   - **From:** `ndratris <wordpress@cms.ndratris.com>` (an address on your own domain, so it isn't marked as spam)
   - **Subject:** `New enquiry: [your-service] — [your-name]`
   - **Additional headers:** `Reply-To: [your-name] <[your-email]>`
   - **Message body:**

```
Name: [your-name]
Email: [your-email]
Company: [your-company]
Needs: [your-service]

[your-message]
```

4. Save, and note the form's **ID**: the number in the shortcode, e.g. `[contact-form-7 id="123" ...]`.

## 2. Connect the site

In `index.html`, find `id="contactForm"` and replace both `FORM_ID` placeholders with the ID:

```html
data-endpoint="https://cms.ndratris.com/wp-json/contact-form-7/v1/contact-forms/123/feedback"
data-form-id="123"
```

In the headless build, this ID becomes a WordPress setting instead.

## 3. Make sure emails arrive

- Install **WP Mail SMTP** and send through IDCloudHost's mail server (or Gmail, Brevo, etc.). PHP's default mail often lands in spam.
- Add SPF and DKIM records for `ndratris.com` in IDCloudHost's DNS (cPanel → Email Deliverability).

## 4. Spam protection

- The site form already has a hidden honeypot field that blocks simple bots.
- For more, add **Cloudflare Turnstile** or **Akismet** to CF7. Both are free for personal sites. Turnstile needs a small addition to the site form. Ask before adding, since it loads a third-party script.

## 5. Test

Submit the form on the live site and check: the success message shows, the email arrives (not in spam), and **Reply** goes to the visitor's address.

## How it works

The site sends a normal `multipart/form-data` POST to
`/wp-json/contact-form-7/v1/contact-forms/{ID}/feedback` with the fields above plus CF7's hidden fields (`_wpcf7`, `_wpcf7_unit_tag`, `_wpcf7_locale`, `_wpcf7_container_post`). CF7 replies with JSON:

| `status` | What the site shows |
|---|---|
| `mail_sent` | Success message, form cleared |
| `validation_failed` | CF7's message next to each invalid field |
| `mail_failed`, `spam`, network error | Error message with a pre-filled "email me directly" link |

WordPress's REST API allows requests from other domains by default, so `ndratris.com` can post to `cms.ndratris.com` without extra setup. A security plugin that blocks the REST API must allow `contact-form-7/v1`.
