// Dabao4U Angel — Terms & Conditions and Privacy Policy.
// Content copied EXACTLY from the lecturer's version (dabao4u/js/legal.js).
// The lecturer's version interpolates CONFIG values (runnerDeposit=20,
// abandonmentFee=5, escrowBuffer=0.15, autoCompleteHours=24); those values are
// inlined below so the rendered text is identical word-for-word.
const rm20 = "RM20.00", rm5 = "RM5.00";

const ABANDON_CLAUSE = `If a Runner abandons an accepted order without valid cause after purchase or pickup ("Order Abandonment"), the Runner agrees to reimburse the Buyer for the full cost of the unfulfilled items and pay a fixed Administrative &amp; Re-dispatch Fee of ${rm5} to cover platform dispute handling and emergency re-assignment.`;

const DEPOSIT_CLAUSE = `Every Runner pays a refundable deposit of ${rm20} before accepting orders. When a Runner stops running, the deposit is refunded in full, less any amounts owed under these Terms, once the Runner has no active orders or open disputes.`;

const TERMS_HTML_LECTURER = `
<article class="legal">
  <div class="notice notice-warn"><b>Draft for a hackathon prototype.</b> Not legal advice. Have a Malaysian lawyer review before real money are involved.</div>
  <p class="muted small">Last updated 1 December 2026</p>

  <h3>1. What Dabao4U is</h3>
  <p>Dabao4U ("we") runs an app that connects university students who need items bought and delivered ("Buyers") with students willing to do it for a delivery fee ("Runners"). We are not a shop, a merchant or a courier. Buyers buy goods from merchants through the Runner, and the delivery arrangement is between the Buyer and the Runner. We provide the platform, payment holding, records and dispute handling.</p>

  <h3>2. Who can use it</h3>
  <ul>
    <li>You must be a currently enrolled university student, register with your university email address, and be at least 18 years old.</li>
    <li>One account per person. Keep your password private; you are responsible for activity on your account.</li>
    <li>We may ask for proof of enrolment and may refuse or close accounts that break these Terms.</li>
  </ul>

  <h3>3. Orders and the delivery fee</h3>
  <ul>
    <li>A Buyer lists the shop, items, estimated prices, drop-off point and the delivery fee they offer.</li>
    <li>A Runner may accept that fee or send a counter-offer. A binding agreement is formed when the Runner accepts the Buyer's fee or the Buyer accepts a counter-offer. The fee is then fixed.</li>
    <li>The Buyer pays the actual shop receipt price plus the agreed fee. Runners must not add any markup to item prices.</li>
    <li>Substitutions are only allowed if the Buyer enabled them or agrees in the in-app chat.</li>
    <li>A Buyer may cancel free of charge until the Runner marks the items as bought. After that, the Buyer must pay for the items.</li>
  </ul>

  <h3>4. Payments and escrow</h3>
  <ul>
    <li><b>Wallet payments</b> are held when a Runner is assigned (estimated items + fee + a 15% buffer) and released to the Runner only when the Buyer confirms delivery, or automatically 24 hours after the Runner marks the order delivered if no problem is reported. Unused amounts return to the Buyer.</li>
    <li><b>Cash and DuitNow</b> payments go directly between Buyer and Runner. We cannot hold or reverse them, but disputes about them are handled under RM10 and the deposit in RM5.</li>
    <li>We do not add a markup to item prices. Any future platform fee will be shown before an order is posted.</li>
    <li>Wallet funds and deposits are held through a licensed payment provider. We never store full card or bank details.</li>
  </ul>

  <h3>5. Runner deposit</h3>
  <p>${DEPOSIT_CLAUSE} We may deduct from the deposit any fee under RM6 and any loss confirmed through a dispute under RM10. If a deduction takes the deposit below ${rm20}, the Runner must top it up before taking new orders. Refunds are paid back to the original payment method within 14 days.</p>

  <h3>6. Order Abandonment</h3>
  <blockquote>${ABANDON_CLAUSE}</blockquote>
  <p>"Valid cause" includes a medical emergency, an accident, a safety threat, or the shop being closed or out of stock (with the Buyer told in chat). Releasing an order before anything is bought costs nothing, but repeated releases may lead to suspension. Where the Buyer paid by wallet, their escrow is refunded in full immediately and the order is re-dispatched to other Runners.</p>

  <h3>7. Buyer responsibilities</h3>
  <ul>
    <li>Give accurate items, prices and drop-off details, and be reachable and present at the drop-off.</li>
    <li>Pay the receipt amount and the agreed fee. Refusing to pay, or not showing up after the items were bought, makes the Buyer liable for the item cost and the fee, and may lead to suspension and recovery of the amount owed.</li>
  </ul>

  <h3>8. Prohibited items</h3>
  <p>No alcohol, tobacco or vape products, prescription-only medicines, weapons, illegal drugs, hazardous goods, counterfeit goods, or anything banned by Malaysian law or university rules. Runners must refuse such orders and report them.</p>

  <h3>9. Conduct and safety</h3>
  <ul>
    <li>Be respectful. Harassment, threats, discrimination and fraud lead to immediate suspension and may be reported to the university and the police.</li>
    <li>Meet in common or public areas where possible. Keep chats and payment discussion inside the app so there is a record.</li>
    <li>Location is only shared while an order is active.</li>
  </ul>

  <h3>10. Problems and disputes</h3>
  <ul>
    <li>Report a problem in the app within 48 hours. We review the chat, timeline, receipts and photos, and may freeze escrow, refund the Buyer, pay the Runner, deduct from a deposit, or suspend accounts.</li>
    <li>Nothing here stops you from making a police report (for example for cheating or criminal breach of trust) or filing a claim, such as in the Small Claims procedure of the Magistrates' Court.</li>
    <li>We may recover amounts owed to us or to another user under these Terms, including through legal action.</li>
  </ul>

  <h3>11. Liability</h3>
  <p>Merchants are responsible for the quality and safety of the goods they sell. To the extent the law allows, our liability for any claim is limited to the fees paid to us for the order concerned. Nothing in these Terms excludes rights you have under the Consumer Protection Act 1999 or any liability that cannot legally be excluded.</p>

  <h3>12. Suspension and closing your account</h3>
  <p>You can close your account at any time once you have no active orders or open disputes; any wallet balance and deposit are refunded. We may suspend or close accounts that break these Terms or the law.</p>

  <h3>13. Privacy</h3>
  <p>How we handle personal data is explained in the Privacy Notice.</p>

  <h3>14. Changes</h3>
  <p>We may update these Terms and will notify you in the app before changes take effect. Continuing to use Dabao4U after that means you accept them.</p>

  <h3>15. Governing law</h3>
  <p>These Terms are governed by the laws of Malaysia, and the courts of Malaysia have jurisdiction.</p>
</article>`;

const PRIVACY_HTML_LECTURER = `
<article class="legal">
  <div class="notice notice-warn"><b>Draft.</b> Written to follow the Personal Data Protection Act 2010 (PDPA).</div>
  <p class="muted small">Last updated 1 December 2026</p>

  <h3>What we collect</h3>
  <ul>
    <li><b>Account:</b> name, university email, university, optional phone number, password (stored only as a salted hash).</li>
    <li><b>Orders:</b> shops, items, prices, drop-off points, chat messages, ratings, reports.</li>
    <li><b>Location:</b> only when you tap "Use my location" or while you are running an active order.</li>
    <li><b>Payments:</b> wallet balance and transaction history. Card and bank details are handled by our payment provider, not us.</li>
  </ul>

  <h3>Why we use it</h3>
  <ul>
    <li>To confirm you are a student, match orders with runners and calculate distances and fees.</li>
    <li>To hold and release payments, handle disputes, and prevent fraud.</li>
    <li>To meet legal obligations and respond to lawful requests from authorities.</li>
  </ul>

  <h3>Who sees it</h3>
  <ul>
    <li>Runners browsing open orders see your first name, rating, shop, items and the drop-off area. Your exact drop-off details and phone number are shown only to the runner who accepts your order, and only while it is active.</li>
    <li>Service providers who run the app for us (hosting, maps, email, payments) under contracts requiring them to protect your data.</li>
    <li>Your university or the police, only where required by law or to investigate a serious safety or fraud report.</li>
  </ul>

  <h3>How long we keep it</h3>
  <p>While your account is open, and order and payment records for up to 7 years for accounting and dispute purposes. Chat messages are deleted 12 months after an order closes unless they are part of a dispute.</p>

  <h3>Keeping it safe</h3>
  <p>Encrypted connections (HTTPS), hashed passwords, access limited to staff who need it, and logged administrative access. If a breach is likely to cause you significant harm, we will notify you and the Personal Data Protection Commissioner as the law requires.</p>

  <h3>Your choices and rights</h3>
  <ul>
    <li>Access or correct your data, or ask for a copy, from the profile page or by contacting us.</li>
    <li>Withdraw consent by closing your account (we keep only what the law requires).</li>
    <li>Turn off location permission at any time in your browser settings.</li>
  </ul>

  <h3>Contact</h3>
  <p>Data protection contact:
    <a href="mailto:dabao4urotic4nai@gmail.com?subject=Data Protection Enquiry"> dabao4urotic4nai@gmail.com. </a>
    You may also complain to the Personal Data Protection Department(JPDP).
  </p>
</article>`;
