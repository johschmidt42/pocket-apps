/**
 * The logo of Dropbox, in its own color. It tells the user that a link goes to Dropbox. The name
 * of the service stands next to it, so a screen reader does not read the logo. See the decision
 * "Logos of OneDrive and Google Drive" in docs/decisions.md.
 */
export function DropboxLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        fill="#0061ff"
        d="M6 1.807 0 5.629l6 3.822 6.001-3.822L6 1.807ZM18 1.807l-6 3.822 6 3.822 6-3.822-6-3.822ZM0 13.274l6 3.822 6.001-3.822L6 9.452l-6 3.822ZM18 9.452l-6 3.822 6 3.822 6-3.822-6-3.822ZM6 18.371l6.001 3.822 6-3.822-6-3.822L6 18.371Z"
      />
    </svg>
  );
}
