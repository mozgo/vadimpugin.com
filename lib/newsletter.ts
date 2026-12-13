/**
 * Newsletter settings. The address letters come from and replies go to is
 * vp@vadimpugin.com and the postal address is 224 West 16th Street, New York,
 * NY 10011, no apartment number; the sender is Vadim Pugin himself (Vadim, Dec 13).
 * One thing is still open and is shown on the site as a visible placeholder:
 *   - the email provider (it sends the confirmation email, hosts the list and
 *     adds the unsubscribe link and postal address to every letter).
 */
export const newsletter = {
  name: "Vadim Pugin newsletter",
  pitch: "Occasional letters about new works, exhibitions, residencies and tools. A few times a year, no more.",
 /** Letters come from this address, and replies and data requests go to it. */
  email: "vp@vadimpugin.com",
  sender: "Vadim Pugin",
  postalAddress: "224 West 16th Street, New York, NY 10011",
  provider: "[EMAIL PROVIDER: to be chosen]",
  policyUpdated: "December 13, 2026",
} as const;

/** True for text that is still a placeholder, so pages can mark it. */
export const isPlaceholder = (text: string) => text.startsWith("[") && text.endsWith("]");
