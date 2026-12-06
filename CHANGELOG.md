# Changelog

All notable changes to the Ultimate Gmail Theme for Roundcube are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

Planned as **v0.2.0**: closer to today's Gmail, right-to-left languages, and the fixes from the
Roundcube 1.7.7 review.

### Added

- Right-to-left layout for Arabic, Hebrew, Persian and other RTL languages: mirrored navigation,
  lists, menus and compose window, mirrored direction icons, and each message shown in its own
  text direction (#21).
- Quick settings panel behind the gear: list density (default, comfortable, compact), theme and
  conversation view, with a link to all settings (#23).
- Reply, Reply all and Forward buttons under each message; attachments shown as cards with a
  download button (#24).
- Phones: an extended Compose button on the mail list, and selecting messages by tapping the
  sender's avatar (#25).
- Search filter chips after a search: unread, flagged, with attachment and a date range (#26).
- Gmail keyboard shortcuts, off until turned on, with a "?" sheet listing them (#27).
- Roundcube 1.7's `markdown_editor` plugin works in the compose window (#20).
- Skin strings in German, Arabic, Hebrew and Persian; compose window, date picker and header
  texts follow the user's language (#14, #21).
- The licence text (CC BY-SA 3.0) and credit to Elastic (#8).

### Changed

- The theme button moved from the header into Quick settings (#23).
- Snackbars no longer show a status icon for plain notices; core's own actions (such as Undo
  after deleting a contact) appear as the snackbar's button (#27).
- Only the widescreen layout the theme draws is offered in Settings (#11).
- Phones open Compose in the same tab, with a way back (#15).
- Read-state updates use Roundcube 1.7.7's `set_message()`; CI checks the core contracts against
  Roundcube 1.7.7 (#16).

### Fixed

- Roboto Flex, the UI font, loads again; pages had fallen back to the system font (#22).
- Empty reading and detail panes ("No message selected") show their text in the user's language
  and direction (#28).
- Dark mode: HTML mail with its own colours is shown as designed, on a light card (#18).
- HTML mail keeps its paragraphs, headings and lists (#19).
- Plain-text mail no longer shows every line break twice (#9).
- First-level subfolders are indented in the folder list (#10).
- Message header: recipient names are inserted as text (#12).
- Roundcube 1.7's warning for spoofed senders is shown in the reading pane (#13).
- Alignment in contacts, filters and the message list (#17).
- The compose formatting button switches a new plain-text message to HTML (#7).
- Select menus inside dialogs, the folder sidebar and back button in the full-page message view,
  contact dialog routing, duplicate toasts and the checkbox hit area (#4, #5).
- Build dependencies refreshed (#2).

## 0.1.0

First release (not tagged on GitHub): a Gmail-inspired skin for Roundcube 1.7 built on Elastic,
with light and dark mode, a responsive three-pane mail view, floating compose, recipient chips and restyled
contacts and settings.
