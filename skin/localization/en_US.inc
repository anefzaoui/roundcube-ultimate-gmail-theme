<?php

/*
 +-----------------------------------------------------------------------+
 | Strings the Gmail skin's own scripts show and Roundcube does not ship. |
 | Roundcube loads en_US first, then the user's language over it          |
 | (meta.json "localization": true).                                      |
 +-----------------------------------------------------------------------+
*/

$labels = [];
// quick settings panel
$labels['gm_quicksettings'] = 'Quick settings';
$labels['gm_allsettings'] = 'See all settings';
$labels['gm_density'] = 'Density';
$labels['gm_density_default'] = 'Default';
$labels['gm_density_comfortable'] = 'Comfortable';
$labels['gm_density_compact'] = 'Compact';
$labels['gm_theme'] = 'Theme';
$labels['gm_theme_system'] = 'System default';
$labels['gm_conversationview'] = 'Conversation view';
$labels['gm_conversationview_hint'] = 'Group the messages of a conversation';
$labels['minimize'] = 'Minimize';
$labels['fullscreen'] = 'Full screen';
$labels['errorloadingheaders'] = 'Could not load the headers';
$labels['gm_anytime'] = 'Any time';
$labels['hours'] = 'Hour';
$labels['minutes'] = 'Minute';
$labels['gm_shortcuts'] = 'Keyboard shortcuts';
$labels['gm_shortcuts_on'] = 'Keyboard shortcuts on';
$labels['clear'] = 'Clear';
// empty reading / detail panes (watermark.html)
$labels['gm_wm_mail'] = 'No message selected';
$labels['gm_wm_mail_text'] = 'Select a message to read it here.';
$labels['gm_wm_contact'] = 'No contact selected';
$labels['gm_wm_contact_text'] = 'Select a contact to see their details.';
$labels['gm_wm_settings'] = 'Your preferences';
$labels['gm_wm_settings_text'] = 'Choose a section to customize your webmail.';
$labels['gm_wm_folders'] = 'Your folders';
$labels['gm_wm_folders_text'] = 'Select a folder to manage its settings.';
$labels['gm_wm_identities'] = 'Your identities';
$labels['gm_wm_identities_text'] = 'Select an identity to edit its details and signature.';
$labels['gm_wm_responses'] = 'Saved responses';
$labels['gm_wm_responses_text'] = 'Create a response or select one to edit.';
$labels['gm_wm_filters'] = 'Mail filters';
$labels['gm_wm_filters_text'] = 'Select a filter to edit its rules and actions.';
$labels['gm_wm_carddav'] = 'Connected address books';
$labels['gm_wm_carddav_text'] = 'Add an account or select an address book to manage it.';
