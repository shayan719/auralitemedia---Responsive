# Auralite Media website

This repository runs the agency website, service directory, blog editor and enquiry inbox on Netlify. The public pages use Auralite Media’s domain for canonical URLs and the sitemap.

## Deploy through GitHub

1. Extract the ZIP on your computer. Create an empty GitHub repository. Choose **Add file → Upload files** and upload the extracted project contents, including the directories. Keep `netlify.toml`, `package.json` and `build.py` at the repository root. Commit the upload. GitHub Desktop can also publish the extracted folder.
2. In Netlify choose **Add new project → Import an existing project**, select GitHub, authorise access to that repository and select its main branch. The included configuration supplies the build command (`npm run build`), functions directory and publish directory. Leave the base directory empty.
3. In the Netlify project environment variables, set **AURALITE_ADMIN_PASSWORD** to a unique, randomly generated password in a password manager. Give it Functions access for your production deploy. Deploy or redeploy after setting it. The dashboard username is **admin**. Keep the password out of Git and the project files.
4. Visit the assigned Netlify HTTPS URL. Open Services, follow a subservice link, send a test enquiry, then open `/dashboard/inbox/` and sign in at the browser prompt. Open **Blog posts** in `/dashboard/`, save a draft and publish a test article. Check its URL and `/sitemap.xml`, then unpublish the test. Use a private browser window on a shared computer and close it when finished.
5. When the Netlify site passes your checks, open Domain management and add your existing domain. Follow Netlify’s specific DNS instructions at your domain provider and verify HTTPS. Preserve existing email DNS records. Subsequent commits to the connected production branch trigger new builds.

## How to manage the site

- Open **Dashboard → Visibility**, check the pages, projects or services you want to hide, and select **Save visibility**. Hiding Portfolio, Blog, the services directory or a parent service hides its entries too. You can still edit them in the dashboard. Uncheck the section and save to restore it. Individually hidden entries stay hidden. New entries also have a **Hide from public website** option in their editor. Use **Blog posts → Unpublish** for an individual article.

- Public enquiries from Contact Us and the service-page forms are saved to your private **Enquiry inbox**. Open a sender’s email address to reply. Submissions are stored in Netlify Blobs. The project does not send automatic email notifications.
- The dashboard supports drafting, publishing, unpublishing and importing Markdown or text articles. Blobs stores articles and enquiries across deployments on the same Netlify project. The export contains the bundled starter article. Records added to any previous host stay with that host and require separate migration.
- Open **/dashboard/** to manage the site. **Pages** edits the existing home, about, contact, services directory and blog landing pages. Expand **Edit existing page text** to keep the original layout while changing its copy. Use **Add page** for a new page at `/pages/your-slug/`. Set the meta title and description, add paragraphs and pictures, and optionally choose a navigation label and order.
- **Services** edits the service directory. Choose **Add service** to create a parent, or **Add subservice** under an existing parent. Services in the same dropdown group appear together. Enable **Show in services dropdown** on the parent and on each child you want visible. Removing a service deletes its subservices as well.
- **Settings** updates the studio location, public phone, WhatsApp, email, logo and favicon. Include the country code in your WhatsApp number. Location-specific editorial copy and SEO titles can be changed separately in Pages and Services.
- To add a picture to a page or blog post, position the cursor in the content field and choose **Insert a picture**. Replace the filename between square brackets with a description. Keep each picture on a separate paragraph. Use PNG, JPEG, GIF or WebP up to 2 MB. Favicon uploads also accept ICO. Publish the page or article to make the changes visible.
- **Publish changes** saves directly to this Netlify project's Blobs store. An open editor detects changes saved from another tab. Copy any unsaved work before reopening a stale editor. Retain the same Netlify project to keep its content, uploaded images and inbox.
- GitHub stores the source. Netlify runs the server function. GitHub Pages and Netlify drag-and-drop static hosting cannot run this dashboard and inbox.
- If you change the production domain, update the canonical origin in `src/worker.mjs` and rebuild.

## Local development

Use Node 22 and Python 3. Run `npm ci` and `npm run build`. For a hosted-equivalent preview, run Netlify Dev with the project linked and a local AURALITE_ADMIN_PASSWORD. Set local credentials in your environment and keep them out of commits.

[Netlify repository import guide](https://docs.netlify.com/start/quickstarts/deploy-from-repository/) · [Netlify Blobs documentation](https://docs.netlify.com/build/data-and-storage/netlify-blobs/)

## Private dashboard and sitemap

Bookmark your dashboard. Its address is omitted from all public navigation, error pages, robots.txt and the sitemap. Existing sign-in credentials continue to work. For an unlisted custom address, set AURALITE_ADMIN_SLUG in Netlify Functions to studio- followed by 8–64 lowercase letters, numbers or hyphens that you choose. Redeploy and bookmark /YOUR-SLUG/. The previous /dashboard/ URL then returns 404. Authentication still applies to every admin route, including uploads. An unlisted address cannot guarantee secrecy if someone shares it.

The public /sitemap.xml is generated on request from the current site records. Published articles, pages, services, subservices, portfolio and project pages appear automatically. Unpublishing an article or removing a project, page or service updates the next sitemap response. Submit this URL to your search engine webmaster tools if desired.

## Portfolio, formatting, footer and policies

Use Dashboard → Portfolio → Add project. Enter a name, URL slug, short description and project details. Insert pictures where needed. The first picture becomes the portfolio card cover. Use Pages → Portfolio to change the introduction or navigation label. Pages also contains the Privacy Policy and Terms and Conditions. Review the starter wording against your actual business practices before launch.

Select text in a content field, then use Bold, Italic or Link. For a link to a section of the same page, insert an Anchor in the body (for example pricing), then link selected text to #pricing. Body fields also support headings, bulleted and numbered lists. Metadata and menu labels are plain text. In Settings, enter social profile URLs and your footer introduction. Leave a profile blank to hide its icon. Custom pages have a Show in footer option.

## Aura and free team follow-up alerts

Set these Netlify environment variables for Functions in production, then redeploy:

- Create a Gemini API key at https://aistudio.google.com/apikey using a free-tier project with billing disabled. Set GEMINI_API_KEY in Netlify. Aura uses gemini-3.1-flash-lite by default. GEMINI_MODEL can select another supported model. CHAT_DAILY_LIMIT caps daily AI requests (default 150). When a quota is exhausted visitors can still ask for a team reply.
- Choose Resend’s Free plan and verify your sending domain. RESEND_API_KEY enables email alerts within that plan’s sending limits. CHAT_EMAIL_FROM must be a sender address on a domain you have verified in Resend. CHAT_TEAM_EMAIL optionally overrides the destination; otherwise alerts go to the public email in Settings.
- Visitors can select Talk to the team at any time or ask for a person in chat. They confirm their name, email, mobile number and brief before sending. The private inbox stores the submitted request first, then the function attempts the email alert. The inbox shows whether email was accepted, failed, unconfirmed or unconfigured. Use Retry team email in the inbox after correcting a delivery issue. Email acceptance does not confirm delivery.
- Chat history stays in the current tab during the conversation. Answer requests send recent messages and relevant public site excerpts to the AI provider. A handoff sends only the details in the callback form to the studio. Without AI credentials, visitors can still request a human reply. Without email credentials, requests still reach the private inbox.
- After deploying, test one service question and one human handoff using your own email. Confirm the request in the dashboard and the alert in your team mailbox.

## Editing content and the homepage

Open Pages, Services, Portfolio or Blog posts and select an entry. In its content editor, choose a heading level and Add heading, or choose Add paragraph or Add picture. Repeat for each section. Move blocks up or down, edit links and emphasis, or remove blocks. Pictures include a description field. Edit source is available for existing Markdown content. Publish changes when ready.

Under Pages → Home, Edit existing page text edits the studio layout. Studio layout pictures replaces the hero artwork and each of the three expertise cards. Restore original artwork switches a slot back. For a completely different homepage, select Build the whole homepage from the content editor below. Add your own H1, pictures and sections in the desired order. Switching back restores your studio layout. Review your privacy page if you previously customized its explanation of chat processing. Aura now sends AI requests to Google Gemini.
