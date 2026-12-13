/**
 * Newsletter settings. The address letters come from and replies go to is
 * vp@vadimpugin.com (Vadim, Dec 13). Three things are still open and are shown on the site
 * as visible placeholders until Vadim picks them:
 *   - the email provider (it sends the confirmation email, hosts the list and
 *     adds the unsubscribe link and postal address to every letter);
 *   - the sender's postal address (US CAN-SPAM needs one in every letter);
 *   - who the sender is legally (Vadim Pugin or Mozgo Labs Inc.).
 */
export const newsletter = {
  name: "Vadim Pugin newsletter",
  pitch: "Occasional letters about new works, exhibitions, residencies and tools. A few times a year, no more.",
 /** Letters come from this address, and replies and data requests go to it. */
  email: "vp@vadimpugin.com",
  sender: "[SENDER: Vadim Pugin or Mozgo Labs Inc.]",
  postalAddress: "[POSTAL ADDRESS: to be chosen]",
  provider: "[EMAIL PROVIDER: to be chosen]",
  policyUpdated: "December 13, 2026",
} as const;

/** True for text that is still a placeholder, so pages can mark it. */
export const isPlaceholder = (text: string) => text.startsWith("[") && text.endsWith("]");
