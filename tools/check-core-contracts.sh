#!/usr/bin/env bash
# Assert the Roundcube core JS/PHP contracts our in-house UI layer overrides still exist.
# Usage: tools/check-core-contracts.sh /path/to/roundcube
set -euo pipefail
RC=${1:?roundcube path}
cd "$(dirname "$0")/.."
fail=0
check() { if grep -q "$2" "$RC/$1"; then echo "ok   $1: $2"; else echo "MISS $1: $2"; fail=1; fi; }
check program/js/app.js "this.show_popup_dialog = function"
check program/js/app.js "this.set_list_options = function"
check program/js/app.js "this.set_cookie = function"
check program/js/app.js "triggerEvent('dialog-open'"
check program/js/app.js "if (!window.onbeforeunload)"
check program/js/app.js "triggerEvent('msglist_layout'"
check program/js/app.js "this.display_message = function"
check program/js/app.js "this.filter_mailbox = function"
check program/actions/mail/index.php "add_gui_object('search_filter'"
check program/actions/mail/index.php "add_gui_object('search_interval'"
check program/js/app.js "this.show_menu = function"
check program/js/app.js "case 'download-attachment':"
check program/js/app.js "this.hide_menu = function"
check program/js/list.js "cell.onclick = function"
check program/js/app.js "this.check_compose_input = function"
check program/js/list.js "get_next_row: function"
check program/js/app.js "this.toggle_editor = function"
check program/js/app.js "this.open_window = function"
check program/js/app.js "this.open_compose_step = function"
check program/js/app.js "this.redirect = function"
check program/js/app.js "this.set_message = function"
check program/js/app.js "this.mark_message = function"
check program/js/app.js "this.location_href = function"
check program/js/app.js "this.add_contact = function"
check program/actions/mail/index.php "'class' => 'suspicious-address-warning'"
check program/lib/Roundcube/rcube_text2html.php "'begin' => '<div class=\"pre\">'"
check program/include/rcmail_output_html.php "meta\['localization'\]"
check program/js/list.js "cell.className = 'selection'"
check program/js/app.js "'padding-left:' + n + ' !important'"
check program/js/editor.js "directionality"
check program/js/editor.js "triggerEvent('editor-init'"
check program/include/rcmail_output_html.php "meta\['extends'\]"
check program/lib/Roundcube/rcube_plugin.php "function local_skin_path"
check plugins/jqueryui/jqueryui.php "jquery-ui.css"
# gui_objects surface must not have grown behind our back
grep -o "gui_objects\.[a-z_0-9]*" "$RC/program/js/app.js" | sort -u | sed 's/gui_objects\.//' > /tmp/gui_objects.now
if diff -u tools/gui_objects.txt /tmp/gui_objects.now; then echo "ok   gui_objects unchanged"; else echo "DIFF gui_objects changed"; fail=1; fi
exit $fail
