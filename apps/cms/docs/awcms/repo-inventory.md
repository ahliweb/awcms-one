# AWCMS Repository Inventory (generated)

> **GENERATED BLOCK — jangan edit tabel di bawah penanda secara manual.** Tabel
> di antara `<!-- BEGIN GENERATED: repo-inventory -->

### Summary

| Aspect                              | Value |
| ----------------------------------- | ----- |
| Registered modules                  | 41    |
| Migrations                          | 490   |
| `awcms_*` tables                    | 396   |
| Tables with `FORCE` RLS             | 373   |
| RLS-free tables (global, by design) | 23    |
| Test files                          | 1308  |
| Route files                         | 1016  |
| ADR                                 | 370   |

### Modules

| Key                    | Version | Status       | Type   | Core | Dependencies                                                                                                                                                          |
| ---------------------- | ------- | ------------ | ------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logging`              | 1.0.0   | active       | —      | no   | `tenant_admin`                                                                                                                                                        |
| `tenant_admin`         | 1.0.0   | active       | —      | no   | —                                                                                                                                                                     |
| `profile_identity`     | 1.0.0   | active       | —      | no   | `tenant_admin`                                                                                                                                                        |
| `identity_access`      | 1.0.0   | active       | —      | no   | `tenant_admin`, `profile_identity`                                                                                                                                    |
| `module_management`    | 0.1.0   | active       | system | yes  | `tenant_admin`, `identity_access`                                                                                                                                     |
| `domain_event_runtime` | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`                                                                                                                          |
| `sync_storage`         | 1.0.0   | active       | system | no   | `tenant_admin`                                                                                                                                                        |
| `workflow`             | 2.0.0   | active       | system | no   | `tenant_admin`, `identity_access`, `domain_event_runtime`                                                                                                             |
| `email`                | 0.6.0   | active       | —      | no   | `tenant_admin`, `profile_identity`, `identity_access`                                                                                                                 |
| `reporting`            | 1.2.0   | active       | —      | no   | `tenant_admin`, `identity_access`, `sync_storage`, `email`, `domain_event_runtime`                                                                                    |
| `theming`              | 1.0.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`                                                                                                                |
| `media_library`        | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`                                                                                                                                     |
| `blog_content`         | 0.12.0  | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`, `logging`                                                                                                     |
| `tenant_domain`        | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`                                                                                                                                     |
| `visitor_analytics`    | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`, `data_lifecycle`, `module_management`                                                                                   |
| `data_lifecycle`       | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`                                                                                                                          |
| `seo_distribution`     | 0.2.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`                                                                                                                |
| `form_drafts`          | 0.1.0   | active       | system | no   | `identity_access`                                                                                                                                                     |
| `site_search`          | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`                                                                                                                |
| `newsletter`           | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`, `email`, `profile_identity`                                                                                   |
| `site_profile`         | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `media_library`, `seo_distribution`                                                                                                |
| `tax`                  | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`, `domain_event_runtime`, `reporting`, `logging`                                                                |
| `comments`             | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `module_management`, `profile_identity`, `domain_event_runtime`                                                                    |
| `idn_admin_regions`    | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`                                                                                                                                     |
| `push_delivery`        | 0.1.0   | active       | —      | no   | `tenant_admin`, `logging`                                                                                                                                             |
| `commerce`             | 0.2.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `domain_event_runtime`, `media_library`, `module_management`, `email`, `profile_identity`, `inventory`, `idn_admin_regions`, `tax` |
| `omes_control`         | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `domain_event_runtime`                                                                                                             |
| `inventory`            | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `logging`, `domain_event_runtime`, `reporting`                                                                                     |
| `procurement`          | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `profile_identity`, `logging`, `domain_event_runtime`, `reporting`, `inventory`                                                    |
| `hr_workforce`         | 0.2.0   | active       | domain | no   | `tenant_admin`, `profile_identity`, `domain_event_runtime`                                                                                                            |
| `whatsapp_delivery`    | 0.1.0   | active       | system | no   | `tenant_admin`, `profile_identity`, `logging`, `domain_event_runtime`                                                                                                 |
| `booking`              | 0.3.0   | active       | —      | no   | `tenant_admin`, `identity_access`, `logging`, `domain_event_runtime`                                                                                                  |
| `hr_commission`        | 0.5.0   | active       | domain | no   | `tenant_admin`, `hr_workforce`, `domain_event_runtime`                                                                                                                |
| `telegram_delivery`    | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`                                                                                                                          |
| `channel_accounts`     | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`                                                                                                                          |
| `website_engagement`   | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`, `module_management`, `tenant_domain`, `domain_event_runtime`, `profile_identity`                                        |
| `social_publishing`    | 0.1.0   | experimental | system | no   | `tenant_admin`, `identity_access`, `logging`, `domain_event_runtime`                                                                                                  |
| `crm_leads`            | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `logging`, `module_management`, `domain_event_runtime`, `profile_identity`                                                         |
| `telegram_engagement`  | 0.1.0   | experimental | system | no   | `tenant_admin`, `identity_access`, `logging`, `module_management`, `domain_event_runtime`, `channel_accounts`                                                         |
| `crm_follow_up`        | 0.1.0   | active       | domain | no   | `tenant_admin`, `identity_access`, `logging`, `module_management`, `domain_event_runtime`, `crm_leads`                                                                |
| `omnichannel_inbox`    | 0.1.0   | active       | system | no   | `tenant_admin`, `identity_access`, `logging`, `module_management`, `domain_event_runtime`, `channel_accounts`                                                         |

### Migrations

| #   | File                                                                        |
| --- | --------------------------------------------------------------------------- |
| 1   | `sql/001_awcms_foundation_schema.sql`                                       |
| 2   | `sql/002_awcms_tenant_office_schema.sql`                                    |
| 3   | `sql/003_awcms_central_profile_schema.sql`                                  |
| 4   | `sql/004_awcms_identity_login_schema.sql`                                   |
| 5   | `sql/005_awcms_abac_access_control_schema.sql`                              |
| 6   | `sql/006_awcms_setup_wizard_schema.sql`                                     |
| 7   | `sql/007_awcms_audit_logging_schema.sql`                                    |
| 8   | `sql/008_awcms_module_management_schema.sql`                                |
| 9   | `sql/009_awcms_domain_event_runtime_schema.sql`                             |
| 10  | `sql/010_awcms_sync_storage_outbox_inbox_schema.sql`                        |
| 11  | `sql/011_awcms_sync_storage_conflict_schema.sql`                            |
| 12  | `sql/012_awcms_object_sync_queue_schema.sql`                                |
| 13  | `sql/013_awcms_workflow_approval_schema.sql`                                |
| 14  | `sql/014_awcms_email_schema.sql`                                            |
| 15  | `sql/015_awcms_reporting_projections_schema.sql`                            |
| 16  | `sql/016_awcms_reporting_permissions.sql`                                   |
| 17  | `sql/017_awcms_enforce_rls_force.sql`                                       |
| 18  | `sql/018_awcms_workflow_concurrency.sql`                                    |
| 19  | `sql/019_awcms_db_role_separation.sql`                                      |
| 20  | `sql/020_awcms_offices_tenant_scoped_fk.sql`                                |
| 21  | `sql/021_awcms_db_role_grants_narrow.sql`                                   |
| 22  | `sql/022_awcms_db_worker_setup_roles.sql`                                   |
| 23  | `sql/023_awcms_seed_office_management_delete_permission.sql`                |
| 24  | `sql/024_awcms_mfa_totp_schema.sql`                                         |
| 25  | `sql/025_awcms_oidc_sso_schema.sql`                                         |
| 26  | `sql/026_awcms_seed_sso_permissions.sql`                                    |
| 27  | `sql/027_awcms_business_scope_assignments_schema.sql`                       |
| 28  | `sql/028_awcms_business_scope_permissions.sql`                              |
| 29  | `sql/029_awcms_sod_schema.sql`                                              |
| 30  | `sql/030_awcms_sod_permissions.sql`                                         |
| 31  | `sql/031_awcms_abac_policy_dsl_schema.sql`                                  |
| 32  | `sql/032_awcms_abac_policy_admin_permissions.sql`                           |
| 33  | `sql/033_awcms_theming_config_schema.sql`                                   |
| 34  | `sql/034_awcms_theming_permissions.sql`                                     |
| 35  | `sql/035_awcms_blog_content_schema.sql`                                     |
| 36  | `sql/036_awcms_blog_content_permissions.sql`                                |
| 37  | `sql/037_awcms_blog_content_presentation_schema.sql`                        |
| 38  | `sql/038_awcms_blog_content_presentation_permissions.sql`                   |
| 39  | `sql/039_awcms_blog_content_internal_tag_links_schema.sql`                  |
| 40  | `sql/040_awcms_blog_content_internal_tag_links_permissions.sql`             |
| 41  | `sql/041_awcms_news_media_object_registry_schema.sql`                       |
| 42  | `sql/042_awcms_news_media_permissions.sql`                                  |
| 43  | `sql/043_awcms_news_portal_tenant_state_schema.sql`                         |
| 44  | `sql/044_awcms_news_portal_homepage_sections_schema.sql`                    |
| 45  | `sql/045_awcms_news_portal_ad_placements_schema.sql`                        |
| 46  | `sql/046_awcms_tenant_domain_schema.sql`                                    |
| 47  | `sql/047_awcms_tenant_domain_permissions.sql`                               |
| 48  | `sql/048_awcms_tenant_domain_lookup_function.sql`                           |
| 49  | `sql/049_awcms_visitor_analytics_permissions.sql`                           |
| 50  | `sql/050_awcms_visitor_analytics_schema.sql`                                |
| 51  | `sql/051_awcms_visitor_analytics_session_lookup_index.sql`                  |
| 52  | `sql/052_awcms_media_library_permission_ownership.sql`                      |
| 53  | `sql/053_awcms_media_library_tenant_state_schema.sql`                       |
| 54  | `sql/054_awcms_media_library_enforcement_permissions.sql`                   |
| 55  | `sql/055_awcms_data_lifecycle_schema.sql`                                   |
| 56  | `sql/056_awcms_data_lifecycle_permissions.sql`                              |
| 57  | `sql/057_awcms_seo_distribution_config_schema.sql`                          |
| 58  | `sql/058_awcms_seo_distribution_config_permissions.sql`                     |
| 59  | `sql/059_awcms_seo_distribution_feed_config_schema.sql`                     |
| 60  | `sql/060_awcms_seo_distribution_redirect_schema.sql`                        |
| 61  | `sql/061_awcms_seo_distribution_redirect_permissions.sql`                   |
| 62  | `sql/062_awcms_form_drafts_schema.sql`                                      |
| 63  | `sql/063_awcms_form_drafts_permissions.sql`                                 |
| 64  | `sql/064_awcms_site_search_schema.sql`                                      |
| 65  | `sql/065_awcms_site_search_permissions.sql`                                 |
| 66  | `sql/066_awcms_comments_schema.sql`                                         |
| 67  | `sql/067_awcms_comments_permissions.sql`                                    |
| 68  | `sql/068_awcms_edge_cache_purge_queue.sql`                                  |
| 69  | `sql/069_awcms_tenant_domains_worker_read.sql`                              |
| 70  | `sql/070_awcms_edge_cache_purges_tenant_guc_fix.sql`                        |
| 71  | `sql/071_awcms_sidebar_menu_schema.sql`                                     |
| 72  | `sql/072_awcms_sidebar_menu_permissions.sql`                                |
| 73  | `sql/073_awcms_identity_password_reset_schema.sql`                          |
| 74  | `sql/074_awcms_identity_self_registration_schema.sql`                       |
| 75  | `sql/075_awcms_identity_self_registration_permissions.sql`                  |
| 76  | `sql/076_awcms_blog_content_absorbs_news_portal_permissions.sql`            |
| 77  | `sql/077_awcms_drop_inert_news_portal_tenant_state.sql`                     |
| 78  | `sql/078_awcms_ad_placement_targeting.sql`                                  |
| 79  | `sql/079_awcms_legacy_ad_ingest_provenance.sql`                             |
| 80  | `sql/080_awcms_idn_admin_regions_schema.sql`                                |
| 81  | `sql/081_awcms_idn_admin_regions_permissions.sql`                           |
| 82  | `sql/082_awcms_identity_machine_credentials_schema.sql`                     |
| 83  | `sql/083_awcms_identity_machine_credentials_permissions.sql`                |
| 84  | `sql/084_awcms_idn_admin_regions_revoke_lifecycle_permissions.sql`          |
| 85  | `sql/085_awcms_platform_scoped_permissions.sql`                             |
| 86  | `sql/086_awcms_tenant_provisioning_permissions.sql`                         |
| 87  | `sql/087_awcms_media_library_revoke_attach_detach_permissions.sql`          |
| 88  | `sql/088_awcms_session_handoff_schema.sql`                                  |
| 89  | `sql/089_awcms_blog_content_revoke_seo_export_permissions.sql`              |
| 90  | `sql/090_awcms_foreign_key_indexes.sql`                                     |
| 91  | `sql/091_awcms_abac_decision_log_retention.sql`                             |
| 92  | `sql/092_awcms_tenant_lifecycle.sql`                                        |
| 93  | `sql/093_awcms_push_delivery_schema.sql`                                    |
| 94  | `sql/094_awcms_push_delivery_permissions.sql`                               |
| 95  | `sql/095_awcms_email_retention.sql`                                         |
| 96  | `sql/096_awcms_object_sync_queue_retention.sql`                             |
| 97  | `sql/097_awcms_domain_event_deliveries_retention.sql`                       |
| 98  | `sql/098_awcms_sync_outbox_not_connected_comment.sql`                       |
| 99  | `sql/099_awcms_sync_outbox_retire.sql`                                      |
| 100 | `sql/100_awcms_session_fingerprint.sql`                                     |
| 101 | `sql/101_awcms_identity_user_sessions_permissions.sql`                      |
| 102 | `sql/102_awcms_access_policies_schema.sql`                                  |
| 103 | `sql/103_awcms_access_assignments_backfill_retire.sql`                      |
| 104 | `sql/104_awcms_user_groups_schema.sql`                                      |
| 105 | `sql/105_awcms_user_groups_permissions.sql`                                 |
| 106 | `sql/106_awcms_identity_invitations_schema.sql`                             |
| 107 | `sql/107_awcms_identity_invitation_permissions.sql`                         |
| 108 | `sql/108_awcms_identity_invitations_worker_grants.sql`                      |
| 109 | `sql/109_awcms_entitlement_schema.sql`                                      |
| 110 | `sql/110_awcms_subscription_lifecycle_worker_grants.sql`                    |
| 111 | `sql/111_awcms_entitlement_catalogue_and_subscriptions.sql`                 |
| 112 | `sql/112_awcms_principals.sql`                                              |
| 113 | `sql/113_awcms_principal_lockout.sql`                                       |
| 114 | `sql/114_awcms_principal_mfa.sql`                                           |
| 115 | `sql/115_awcms_tenant_selection.sql`                                        |
| 116 | `sql/116_awcms_partners.sql`                                                |
| 117 | `sql/117_awcms_delegated_access.sql`                                        |
| 118 | `sql/118_awcms_two_sided_attribution.sql`                                   |
| 119 | `sql/119_awcms_partner_surface.sql`                                         |
| 120 | `sql/120_awcms_grant_outlives_engagement.sql`                               |
| 121 | `sql/121_awcms_machine_credential_write_class.sql`                          |
| 122 | `sql/122_awcms_identity_machine_credential_write_permissions.sql`           |
| 123 | `sql/123_awcms_partner_registry_permissions.sql`                            |
| 124 | `sql/124_awcms_partner_suspension.sql`                                      |
| 125 | `sql/125_awcms_subject_requests.sql`                                        |
| 126 | `sql/126_awcms_subject_request_permissions.sql`                             |
| 127 | `sql/127_awcms_worker_on_conflict_select_grants.sql`                        |
| 128 | `sql/128_awcms_principal_preferences.sql`                                   |
| 129 | `sql/129_awcms_worker_lifecycle_purge_grants.sql`                           |
| 130 | `sql/130_awcms_principal_time_zone.sql`                                     |
| 131 | `sql/131_awcms_blog_content_classification_dimensions.sql`                  |
| 132 | `sql/132_awcms_blog_content_institution_permissions.sql`                    |
| 133 | `sql/133_awcms_blog_content_scheduled_unpublish.sql`                        |
| 134 | `sql/134_awcms_blog_portable_text_body.sql`                                 |
| 135 | `sql/135_awcms_site_profile_schema.sql`                                     |
| 136 | `sql/136_awcms_blog_pages_worker_select.sql`                                |
| 137 | `sql/137_awcms_media_rights_metadata.sql`                                   |
| 138 | `sql/138_awcms_blog_legacy_provenance.sql`                                  |
| 139 | `sql/139_awcms_newsletter_schema.sql`                                       |
| 140 | `sql/140_awcms_site_search_term_facets.sql`                                 |
| 141 | `sql/141_awcms_repair_jsonb_string_bodies.sql`                              |
| 142 | `sql/142_awcms_delegated_access_expiry_sweep.sql`                           |
| 143 | `sql/143_awcms_blog_list_ordering_indexes.sql`                              |
| 144 | `sql/144_awcms_credential_epoch.sql`                                        |
| 145 | `sql/145_awcms_subject_actor_indexes.sql`                                   |
| 146 | `sql/146_awcms_identity_public_byline.sql`                                  |
| 147 | `sql/147_awcms_blog_pages_drop_legacy_provenance.sql`                       |
| 148 | `sql/148_awcms_permission_description_resync.sql`                           |
| 149 | `sql/149_awcms_idn_admin_regions_rejection_reason.sql`                      |
| 150 | `sql/150_awcms_idn_admin_regions_dataset_diff_indexes.sql`                  |
| 151 | `sql/151_awcms_ad_placement_content_class.sql`                              |
| 152 | `sql/152_awcms_media_rights_adjudication_permission.sql`                    |
| 153 | `sql/153_awcms_blog_institution_logo.sql`                                   |
| 154 | `sql/154_awcms_omes_control_schema.sql`                                     |
| 155 | `sql/155_awcms_omes_control_permissions.sql`                                |
| 156 | `sql/156_awcms_omes_control_worker_grant_narrow.sql`                        |
| 157 | `sql/157_awcms_omes_control_operation_workflow_link.sql`                    |
| 158 | `sql/158_awcms_omes_control_enrollment_challenges.sql`                      |
| 159 | `sql/159_awcms_omes_control_worker_ingestion.sql`                           |
| 160 | `sql/160_awcms_omes_ai_privacy_schema.sql`                                  |
| 161 | `sql/161_awcms_omes_ai_privacy_permissions.sql`                             |
| 162 | `sql/162_awcms_omes_worker_results_job_id_optional.sql`                     |
| 163 | `sql/163_awcms_omes_hermes_orchestration_schema.sql`                        |
| 164 | `sql/164_awcms_omes_hermes_orchestration_permissions.sql`                   |
| 165 | `sql/165_awcms_omes_architecture_permissions.sql`                           |
| 166 | `sql/166_awcms_omes_repository_progress_schema.sql`                         |
| 167 | `sql/167_awcms_omes_repository_progress_permissions.sql`                    |
| 168 | `sql/168_awcms_omes_mission_control_replay_indexes.sql`                     |
| 169 | `sql/169_awcms_inventory_schema.sql`                                        |
| 170 | `sql/170_awcms_inventory_permissions.sql`                                   |
| 171 | `sql/171_awcms_tax_rule_versions_schema.sql`                                |
| 172 | `sql/172_awcms_tax_snapshots_schema.sql`                                    |
| 173 | `sql/173_awcms_tax_permissions.sql`                                         |
| 174 | `sql/174_awcms_procurement_schema.sql`                                      |
| 175 | `sql/175_awcms_procurement_permissions.sql`                                 |
| 176 | `sql/176_awcms_hr_workforce_schema.sql`                                     |
| 177 | `sql/177_awcms_hr_workforce_permissions.sql`                                |
| 178 | `sql/178_awcms_whatsapp_delivery_schema.sql`                                |
| 179 | `sql/179_awcms_whatsapp_delivery_permissions.sql`                           |
| 180 | `sql/180_awcms_booking_schema.sql`                                          |
| 181 | `sql/181_awcms_booking_permissions.sql`                                     |
| 182 | `sql/182_awcms_hr_commission_rules_schema.sql`                              |
| 183 | `sql/183_awcms_hr_commission_permissions.sql`                               |
| 184 | `sql/184_awcms_hr_shifts_schema.sql`                                        |
| 185 | `sql/185_awcms_hr_shifts_permissions.sql`                                   |
| 186 | `sql/186_awcms_booking_availability.sql`                                    |
| 187 | `sql/187_awcms_hr_commission_rules_backdated.sql`                           |
| 188 | `sql/188_awcms_hr_commission_accruals_schema.sql`                           |
| 189 | `sql/189_awcms_hr_commission_accrual_permissions.sql`                       |
| 190 | `sql/198_awcms_hr_attendance_schema.sql`                                    |
| 191 | `sql/199_awcms_hr_attendance_permissions.sql`                               |
| 192 | `sql/200_awcms_booking_hold_expiry_sweep.sql`                               |
| 193 | `sql/204_awcms_booking_stay_blocks.sql`                                     |
| 194 | `sql/208_awcms_booking_reschedule_lineage.sql`                              |
| 195 | `sql/209_awcms_booking_expiry_event_facts.sql`                              |
| 196 | `sql/216_awcms_telegram_delivery_schema.sql`                                |
| 197 | `sql/217_awcms_telegram_delivery_bootstrap.sql`                             |
| 198 | `sql/218_awcms_telegram_delivery_permissions.sql`                           |
| 199 | `sql/224_awcms_sensitive_read_windows.sql`                                  |
| 200 | `sql/228_awcms_hr_employment_link_guard.sql`                                |
| 201 | `sql/236_awcms_hr_commission_beneficiary_snapshot.sql`                      |
| 202 | `sql/237_awcms_hr_commission_sod_fail_closed.sql`                           |
| 203 | `sql/240_awcms_booking_block_unit_coverage.sql`                             |
| 204 | `sql/241_awcms_booking_block_release_one_timestamp.sql`                     |
| 205 | `sql/244_awcms_booking_reporting_facts.sql`                                 |
| 206 | `sql/252_awcms_workflow_approval_immutability.sql`                          |
| 207 | `sql/256_awcms_idempotency_actor_scope.sql`                                 |
| 208 | `sql/260_awcms_mfa_pending_factor_binding.sql`                              |
| 209 | `sql/261_awcms_principal_other_tenant_identity.sql`                         |
| 210 | `sql/262_awcms_mfa_enrollment_grant_origin.sql`                             |
| 211 | `sql/276_awcms_idempotency_keys_worker_purge_grant.sql`                     |
| 212 | `sql/280_awcms_hr_attendance_settle_worker_grants.sql`                      |
| 213 | `sql/281_awcms_hr_attendance_correction_decider_nullable.sql`               |
| 214 | `sql/284_awcms_booking_reminder_intents.sql`                                |
| 215 | `sql/285_awcms_booking_reminder_functions.sql`                              |
| 216 | `sql/288_awcms_telegram_binding_pin_proof.sql`                              |
| 217 | `sql/296_awcms_trigger_function_search_path_pin.sql`                        |
| 218 | `sql/300_awcms_procurement_approval_binding.sql`                            |
| 219 | `sql/301_awcms_workflow_engine_binding.sql`                                 |
| 220 | `sql/302_awcms_hr_attendance_notice_worker_grants.sql`                      |
| 221 | `sql/303_awcms_lifecycle_delegated_count_functions.sql`                     |
| 222 | `sql/304_awcms_worker_credential_column_revoke.sql`                         |
| 223 | `sql/305_awcms_booking_staff_assignments.sql`                               |
| 224 | `sql/306_awcms_hr_geolocation_evidence.sql`                                 |
| 225 | `sql/308_awcms_hr_workforce_metrics_permissions.sql`                        |
| 226 | `sql/310_awcms_setup_role_credential_column_revoke.sql`                     |
| 227 | `sql/311_awcms_payroll_boundary_markers.sql`                                |
| 228 | `sql/313_awcms_hr_self_service_permissions.sql`                             |
| 229 | `sql/314_awcms_push_subscription_auth_secret_ciphertext.sql`                |
| 230 | `sql/315_awcms_push_messages_recipient.sql`                                 |
| 231 | `sql/316_awcms_hr_commission_intake.sql`                                    |
| 232 | `sql/317_awcms_hr_commission_intake_permissions.sql`                        |
| 233 | `sql/318_awcms_channel_accounts_schema.sql`                                 |
| 234 | `sql/319_awcms_channel_accounts_permissions.sql`                            |
| 235 | `sql/320_awcms_channel_accounts_integrity_guards.sql`                       |
| 236 | `sql/321_awcms_hr_commission_intake_cap_and_fairness.sql`                   |
| 237 | `sql/322_awcms_whatsapp_sender_routing.sql`                                 |
| 238 | `sql/323_awcms_whatsapp_sender_routing_permissions.sql`                     |
| 239 | `sql/324_awcms_whatsapp_sender_routing_hardening.sql`                       |
| 240 | `sql/325_awcms_website_engagement_schema.sql`                               |
| 241 | `sql/326_awcms_website_engagement_permissions.sql`                          |
| 242 | `sql/327_awcms_website_engagement_integrity_guards.sql`                     |
| 243 | `sql/328_awcms_whatsapp_sender_secret_visibility.sql`                       |
| 244 | `sql/329_awcms_whatsapp_sender_guard_shape.sql`                             |
| 245 | `sql/330_awcms_social_publishing_schema.sql`                                |
| 246 | `sql/331_awcms_social_publishing_permissions.sql`                           |
| 247 | `sql/340_awcms_channel_provider_risk_acknowledgements.sql`                  |
| 248 | `sql/341_awcms_channel_provider_risk_acknowledgements_permissions.sql`      |
| 249 | `sql/342_awcms_crm_leads_schema.sql`                                        |
| 250 | `sql/343_awcms_crm_leads_permissions.sql`                                   |
| 251 | `sql/344_awcms_crm_leads_integrity_guards.sql`                              |
| 252 | `sql/346_awcms_email_sender_routing.sql`                                    |
| 253 | `sql/347_awcms_email_sender_routing_permissions.sql`                        |
| 254 | `sql/348_awcms_email_sender_worker_visibility.sql`                          |
| 255 | `sql/350_awcms_telegram_engagement_schema.sql`                              |
| 256 | `sql/351_awcms_telegram_engagement_permissions.sql`                         |
| 257 | `sql/352_awcms_telegram_engagement_integrity_guards.sql`                    |
| 258 | `sql/353_awcms_telegram_engagement_dispatch_role.sql`                       |
| 259 | `sql/354_awcms_whatsapp_consent_business_scope.sql`                         |
| 260 | `sql/357_awcms_social_publishing_retention.sql`                             |
| 261 | `sql/358_awcms_social_dispatch_credential_role.sql`                         |
| 262 | `sql/359_awcms_social_publish_external_post_id_shape.sql`                   |
| 263 | `sql/360_awcms_whatsapp_sender_progress_stream.sql`                         |
| 264 | `sql/365_awcms_whatsapp_meta_sender_binding.sql`                            |
| 265 | `sql/366_awcms_whatsapp_meta_sender_binding_permissions.sql`                |
| 266 | `sql/369_awcms_crm_follow_up_schema.sql`                                    |
| 267 | `sql/370_awcms_crm_follow_up_permissions.sql`                               |
| 268 | `sql/371_awcms_crm_follow_up_email_categories.sql`                          |
| 269 | `sql/373_awcms_social_dispatch_runtime_grants.sql`                          |
| 270 | `sql/374_awcms_telegram_dispatch_outbox_bounds.sql`                         |
| 271 | `sql/379_awcms_email_provider_events_quarantine.sql`                        |
| 272 | `sql/380_awcms_email_webhook_permissions.sql`                               |
| 273 | `sql/382_awcms_omnichannel_inbox_schema.sql`                                |
| 274 | `sql/383_awcms_omnichannel_inbox_permissions.sql`                           |
| 275 | `sql/384_awcms_omnichannel_inbox_integrity_guards.sql`                      |
| 276 | `sql/386_awcms_social_dispatch_source_recheck.sql`                          |
| 277 | `sql/388_awcms_booking_worker_transitions.sql`                              |
| 278 | `sql/392_awcms_whatsapp_worker_queue_column_grants.sql`                     |
| 279 | `sql/393_awcms_whatsapp_meta_webhook_clock_and_replay.sql`                  |
| 280 | `sql/394_awcms_whatsapp_worker_queue_insert_and_delete_floor.sql`           |
| 281 | `sql/397_awcms_blog_revisions_worker_grant.sql`                             |
| 282 | `sql/398_awcms_channel_accounts_access_mode.sql`                            |
| 283 | `sql/399_awcms_channel_accounts_last_owner_guard.sql`                       |
| 284 | `sql/408_awcms_audit_events_append_only_for_app_role.sql`                   |
| 285 | `sql/409_awcms_append_only_ledgers_for_app_role.sql`                        |
| 286 | `sql/410_awcms_email_worker_categories_allow_list.sql`                      |
| 287 | `sql/413_awcms_inbox_status_progress_stream.sql`                            |
| 288 | `sql/414_awcms_omes_workflow_verdict_worker_grants.sql`                     |
| 289 | `sql/415_awcms_email_messages_worker_update_columns.sql`                    |
| 290 | `sql/416_awcms_channel_accounts_claim_on_verify.sql`                        |
| 291 | `sql/418_awcms_realtime_wake_hint_notify.sql`                               |
| 292 | `sql/420_awcms_catalog_boundary_audit_role.sql`                             |
| 293 | `sql/426_awcms_social_dispatch_credential_report_function.sql`              |
| 294 | `sql/427_awcms_social_dispatch_secret_view_and_value_bounds.sql`            |
| 295 | `sql/428_awcms_social_dispatch_session_timeouts.sql`                        |
| 296 | `sql/430_awcms_crm_leads_deleted_list_index.sql`                            |
| 297 | `sql/432_awcms_abac_policy_version_counter.sql`                             |
| 298 | `sql/436_awcms_telegram_dispatch_health_report_function.sql`                |
| 299 | `sql/437_awcms_telegram_dispatch_session_timeouts.sql`                      |
| 300 | `sql/442_awcms_principal_recovery_codes_factor_independent.sql`             |
| 301 | `sql/443_awcms_session_step_up_method.sql`                                  |
| 302 | `sql/446_awcms_session_handoff_step_up_freshness.sql`                       |
| 303 | `sql/460_awcms_email_senders_verify_role.sql`                               |
| 304 | `sql/461_awcms_email_sender_dns_evidence.sql`                               |
| 305 | `sql/464_awcms_contact_link_evidence_schema.sql`                            |
| 306 | `sql/465_awcms_contact_link_evidence_permissions.sql`                       |
| 307 | `sql/466_awcms_crm_follow_up_retention.sql`                                 |
| 308 | `sql/468_awcms_email_test_send.sql`                                         |
| 309 | `sql/470_awcms_public_form_challenge_burns.sql`                             |
| 310 | `sql/472_awcms_principal_passkeys.sql`                                      |
| 311 | `sql/474_awcms_inbox_sla_daily_summaries.sql`                               |
| 312 | `sql/478_awcms_channel_connection_external_subject.sql`                     |
| 313 | `sql/479_awcms_social_token_role.sql`                                       |
| 314 | `sql/482_awcms_social_token_exchange_writes.sql`                            |
| 315 | `sql/484_awcms_session_last_seen_at.sql`                                    |
| 316 | `sql/485_awcms_end_own_sessions_everywhere.sql`                             |
| 317 | `sql/486_awcms_session_reauth_failure_budget.sql`                           |
| 318 | `sql/490_awcms_email_test_recipients_manage.sql`                            |
| 319 | `sql/495_awcms_push_delivery_progress_stream.sql`                           |
| 320 | `sql/500_awcms_omes_enrollments_signature_scheme.sql`                       |
| 321 | `sql/520_awcms_telegram_delivery_progress_stream.sql`                       |
| 322 | `sql/540_awcms_tenant_scoped_fk_parent_keys.sql`                            |
| 323 | `sql/541_awcms_tenant_scoped_fk_composite_keys.sql`                         |
| 324 | `sql/542_awcms_tenant_scoped_fk_composite_validate.sql`                     |
| 325 | `sql/550_awcms_passkey_s3_prerequisites.sql`                                |
| 326 | `sql/551_awcms_principal_webauthn_user_handle.sql`                          |
| 327 | `sql/570_awcms_social_dispatch_telegram_channel.sql`                        |
| 328 | `sql/580_awcms_end_everywhere_idle_check.sql`                               |
| 329 | `sql/590_awcms_email_delivery_progress_stream.sql`                          |
| 330 | `sql/600_awcms_inbox_notes.sql`                                             |
| 331 | `sql/601_awcms_inbox_notes_permissions.sql`                                 |
| 332 | `sql/610_awcms_visitor_sessions_retention.sql`                              |
| 333 | `sql/660_awcms_channel_accounts_publish_authorization.sql`                  |
| 334 | `sql/661_awcms_social_dispatch_require_bot_publish_authorization.sql`       |
| 335 | `sql/670_awcms_social_token_refresh_swap.sql`                               |
| 336 | `sql/690_awcms_profile_identifier_protection_expand.sql`                    |
| 337 | `sql/691_awcms_procurement_identifier_protection_expand.sql`                |
| 338 | `sql/740_awcms_crm_leads_pipeline_scope_immutable.sql`                      |
| 339 | `sql/780_awcms_comments_blog_composite_fk_parent_keys.sql`                  |
| 340 | `sql/781_awcms_comments_blog_composite_fk_keys.sql`                         |
| 341 | `sql/782_awcms_comments_blog_composite_fk_validate.sql`                     |
| 342 | `sql/790_awcms_crm_lead_notes.sql`                                          |
| 343 | `sql/791_awcms_crm_lead_notes_permissions.sql`                              |
| 344 | `sql/800_awcms_crm_milestones.sql`                                          |
| 345 | `sql/801_awcms_crm_milestones_permissions.sql`                              |
| 346 | `sql/830_awcms_social_token_refresh_hardening.sql`                          |
| 347 | `sql/880_awcms_news_media_objects_visibility.sql`                           |
| 348 | `sql/881_awcms_media_library_media_download_permission.sql`                 |
| 349 | `sql/882_awcms_idn_population_stats.sql`                                    |
| 350 | `sql/883_awcms_idn_population_kepmendagri_source.sql`                       |
| 351 | `sql/901_awcms_commerce_schema.sql`                                         |
| 352 | `sql/902_awcms_commerce_permissions.sql`                                    |
| 353 | `sql/903_awcms_commerce_worker_lifecycle_purge_grants.sql`                  |
| 354 | `sql/904_awcms_commerce_product_columns.sql`                                |
| 355 | `sql/905_awcms_commerce_product_images_variants.sql`                        |
| 356 | `sql/906_awcms_commerce_restore_permissions.sql`                            |
| 357 | `sql/907_awcms_commerce_list_filter_indexes.sql`                            |
| 358 | `sql/908_awcms_commerce_relations_worker_lifecycle_purge_grants.sql`        |
| 359 | `sql/909_awcms_commerce_marketing_schema.sql`                               |
| 360 | `sql/910_awcms_commerce_store_settings.sql`                                 |
| 361 | `sql/911_awcms_commerce_marketing_permissions.sql`                          |
| 362 | `sql/912_awcms_commerce_marketing_worker_lifecycle_purge_grants.sql`        |
| 363 | `sql/913_awcms_commerce_customers_orders_schema.sql`                        |
| 364 | `sql/914_awcms_commerce_customers_orders_permissions.sql`                   |
| 365 | `sql/915_awcms_commerce_customers_orders_worker_lifecycle_purge_grants.sql` |
| 366 | `sql/916_awcms_commerce_orders_expire_worker_write_grants.sql`              |
| 367 | `sql/917_awcms_commerce_customer_accounts_schema.sql`                       |
| 368 | `sql/918_awcms_commerce_customer_auth_worker_lifecycle_purge_grants.sql`    |
| 369 | `sql/919_awcms_commerce_customer_otp_email_template.sql`                    |
| 370 | `sql/920_awcms_commerce_customer_addresses_default_index.sql`               |
| 371 | `sql/921_awcms_commerce_affiliates_schema.sql`                              |
| 372 | `sql/922_awcms_commerce_affiliates_permissions.sql`                         |
| 373 | `sql/923_awcms_commerce_affiliates_worker_lifecycle_purge_grants.sql`       |
| 374 | `sql/924_awcms_commerce_shipping_rates_schema.sql`                          |
| 375 | `sql/925_awcms_commerce_whatsapp_outbox_otp_channel.sql`                    |
| 376 | `sql/926_awcms_commerce_payment_gateway_schema.sql`                         |
| 377 | `sql/927_awcms_commerce_conversations_schema.sql`                           |
| 378 | `sql/928_awcms_commerce_conversations_permissions.sql`                      |
| 379 | `sql/929_awcms_commerce_campaigns_schema.sql`                               |
| 380 | `sql/930_awcms_commerce_campaigns_permissions.sql`                          |
| 381 | `sql/931_awcms_commerce_pos_schema.sql`                                     |
| 382 | `sql/932_awcms_commerce_pos_permissions.sql`                                |
| 383 | `sql/933_awcms_commerce_reporting_projections_schema.sql`                   |
| 384 | `sql/934_awcms_commerce_payment_events_amount_mismatch.sql`                 |
| 385 | `sql/935_awcms_commerce_product_type_extension.sql`                         |
| 386 | `sql/936_awcms_commerce_entitlements_schema.sql`                            |
| 387 | `sql/937_awcms_commerce_entitlements_worker_grants.sql`                     |
| 388 | `sql/938_awcms_commerce_entitlements_permissions.sql`                       |
| 389 | `sql/939_awcms_commerce_protected_media_links_schema.sql`                   |
| 390 | `sql/940_awcms_commerce_payment_allocations_schema.sql`                     |
| 391 | `sql/941_awcms_commerce_payment_allocations_permissions.sql`                |
| 392 | `sql/942_awcms_commerce_payment_allocations_worker_grants.sql`              |
| 393 | `sql/943_awcms_commerce_payment_allocations_backfill.sql`                   |
| 394 | `sql/945_awcms_commerce_returns_report_schema.sql`                          |
| 395 | `sql/946_awcms_commerce_returns_report_permissions.sql`                     |
| 396 | `sql/947_awcms_commerce_inventory_adapter.sql`                              |
| 397 | `sql/948_awcms_commerce_tax_adapter.sql`                                    |
| 398 | `sql/950_awcms_commerce_loyalty_schema.sql`                                 |
| 399 | `sql/951_awcms_commerce_loyalty_worker_grants.sql`                          |
| 400 | `sql/952_awcms_commerce_loyalty_permissions.sql`                            |
| 401 | `sql/953_awcms_commerce_bundles_schema.sql`                                 |
| 402 | `sql/954_awcms_commerce_bundles_order_snapshot.sql`                         |
| 403 | `sql/955_awcms_commerce_bundles_worker_grants.sql`                          |
| 404 | `sql/960_awcms_commerce_attributes_schema.sql`                              |
| 405 | `sql/961_awcms_commerce_attributes_permissions.sql`                         |
| 406 | `sql/962_awcms_commerce_attributes_worker_grants.sql`                       |
| 407 | `sql/963_awcms_commerce_attributes_value_indexes.sql`                       |
| 408 | `sql/964_awcms_commerce_catalog_import_batches.sql`                         |
| 409 | `sql/965_awcms_commerce_document_deliveries_schema.sql`                     |
| 410 | `sql/966_awcms_commerce_document_deliveries_permissions.sql`                |
| 411 | `sql/967_awcms_commerce_document_deliveries_worker_grants.sql`              |
| 412 | `sql/970_awcms_commerce_register_schema.sql`                                |
| 413 | `sql/971_awcms_commerce_register_stamping.sql`                              |
| 414 | `sql/972_awcms_commerce_register_permissions.sql`                           |
| 415 | `sql/973_awcms_commerce_register_worker_grants.sql`                         |
| 416 | `sql/974_awcms_commerce_register_reversal_stamp.sql`                        |
| 417 | `sql/975_awcms_commerce_barcodes_schema.sql`                                |
| 418 | `sql/976_awcms_commerce_barcodes_permissions.sql`                           |
| 419 | `sql/980_awcms_commerce_documents_schema.sql`                               |
| 420 | `sql/981_awcms_commerce_documents_permissions.sql`                          |
| 421 | `sql/982_awcms_commerce_documents_worker_grants.sql`                        |
| 422 | `sql/985_awcms_commerce_stored_value_schema.sql`                            |
| 423 | `sql/986_awcms_commerce_stored_value_payment_integration.sql`               |
| 424 | `sql/987_awcms_commerce_stored_value_permissions.sql`                       |
| 425 | `sql/988_awcms_commerce_stored_value_worker_grants.sql`                     |
| 426 | `sql/990_awcms_commerce_expenses_schema.sql`                                |
| 427 | `sql/991_awcms_commerce_expenses_register_link.sql`                         |
| 428 | `sql/992_awcms_commerce_expenses_permissions.sql`                           |
| 429 | `sql/993_awcms_commerce_expenses_worker_grants.sql`                         |
| 430 | `sql/994_awcms_commerce_returns_schema.sql`                                 |
| 431 | `sql/995_awcms_commerce_returns_integration.sql`                            |
| 432 | `sql/996_awcms_commerce_returns_permissions.sql`                            |
| 433 | `sql/997_awcms_commerce_returns_worker_grants.sql`                          |
| 434 | `sql/998_awcms_commerce_operational_reports_schema.sql`                     |
| 435 | `sql/999_awcms_commerce_operational_reports_permissions.sql`                |
| 436 | `sql/1000_awcms_commerce_returns_tax_refund.sql`                            |
| 437 | `sql/1001_awcms_commerce_segments_schema.sql`                               |
| 438 | `sql/1002_awcms_commerce_segments_evaluation_indexes.sql`                   |
| 439 | `sql/1003_awcms_commerce_segments_permissions.sql`                          |
| 440 | `sql/1004_awcms_commerce_segments_worker_grants.sql`                        |
| 441 | `sql/1005_awcms_commerce_loyalty_segment_eligibility.sql`                   |
| 442 | `sql/1007_awcms_commerce_campaign_segment_audience.sql`                     |
| 443 | `sql/1010_awcms_commerce_loyalty_redemption_schema.sql`                     |
| 444 | `sql/1011_awcms_commerce_loyalty_redemption_ledger.sql`                     |
| 445 | `sql/1012_awcms_commerce_loyalty_redemption_worker_grants.sql`              |
| 446 | `sql/1013_awcms_commerce_campaign_dispatch_worker_grants.sql`               |
| 447 | `sql/1020_awcms_commerce_retention_projection_schema.sql`                   |
| 448 | `sql/1021_awcms_commerce_retention_projection_permissions.sql`              |
| 449 | `sql/1025_awcms_commerce_gateway_deposit_sessions.sql`                      |
| 450 | `sql/1026_awcms_commerce_payment_gateway_session_status_guard.sql`          |
| 451 | `sql/1027_awcms_commerce_whatsapp_mode.sql`                                 |
| 452 | `sql/1028_awcms_commerce_whatsapp_mode_permissions.sql`                     |
| 453 | `sql/1030_awcms_commerce_commission_attribution_schema.sql`                 |
| 454 | `sql/1031_awcms_commerce_commission_attribution_permissions_grants.sql`     |
| 455 | `sql/1032_awcms_commerce_trigger_function_search_path.sql`                  |
| 456 | `sql/1033_awcms_commerce_campaign_worker_email_category.sql`                |
| 457 | `sql/1034_awcms_commerce_lifecycle_surrogate_id.sql`                        |
| 458 | `sql/1035_awcms_commerce_booking_links_schema.sql`                          |
| 459 | `sql/1036_awcms_commerce_product_deposit_policies.sql`                      |
| 460 | `sql/1037_awcms_commerce_cancellation_policies.sql`                         |
| 461 | `sql/1038_awcms_commerce_booking_refund_decisions.sql`                      |
| 462 | `sql/1039_awcms_commerce_booking_adapter_permissions.sql`                   |
| 463 | `sql/1040_awcms_commerce_booking_adapter_settings_and_worker_grants.sql`    |
| 464 | `sql/1041_awcms_commerce_booking_reservation_permissions.sql`               |
| 465 | `sql/1043_awcms_commerce_booking_cancellation_schema.sql`                   |
| 466 | `sql/1044_awcms_commerce_booking_cancellation_permissions.sql`              |
| 467 | `sql/1045_awcms_commerce_booking_reschedule.sql`                            |
| 468 | `sql/1046_awcms_commerce_booking_pos.sql`                                   |
| 469 | `sql/1047_awcms_commerce_booking_revenue_projection.sql`                    |
| 470 | `sql/1050_awcms_commerce_booking_offering_link_resources.sql`               |
| 471 | `sql/1051_awcms_commerce_commission_reversal_worker_grants.sql`             |
| 472 | `sql/1052_awcms_commerce_commission_attributed_sources.sql`                 |
| 473 | `sql/1053_awcms_commerce_commission_revoke_payroll_worker_grants.sql`       |
| 474 | `sql/1054_awcms_commerce_booking_pos_guard_marker.sql`                      |
| 475 | `sql/1055_awcms_commerce_booking_revenue_refund_payable.sql`                |
| 476 | `sql/1056_awcms_commerce_customer_push_devices_schema.sql`                  |
| 477 | `sql/1057_awcms_commerce_customer_push_outbox_schema.sql`                   |
| 478 | `sql/1058_awcms_commerce_customer_push_worker_grants.sql`                   |
| 479 | `sql/1059_awcms_commerce_customer_push_permissions.sql`                     |
| 480 | `sql/1060_awcms_commerce_segment_rule_schema_version.sql`                   |
| 481 | `sql/1061_awcms_commerce_customer_push_fanout_worker_grants.sql`            |
| 482 | `sql/1062_awcms_commerce_booking_revenue_export_permission.sql`             |
| 483 | `sql/1063_awcms_commerce_commission_submissions.sql`                        |
| 484 | `sql/1064_awcms_commerce_worker_email_category_data.sql`                    |
| 485 | `sql/1065_awcms_commerce_worker_tenant_modules_columns.sql`                 |
| 486 | `sql/1066_awcms_commerce_customer_subject_requests.sql`                     |
| 487 | `sql/1067_awcms_commerce_customer_erasure_marker.sql`                       |
| 488 | `sql/1068_awcms_commerce_customer_subject_permissions.sql`                  |
| 489 | `sql/1069_awcms_commerce_crm_lead_links.sql`                                |
| 490 | `sql/1070_awcms_commerce_crm_lead_link_permissions.sql`                     |

### Tables & Row-Level Security

| Table                                            | Created in                                                    | RLS | FORCE |
| ------------------------------------------------ | ------------------------------------------------------------- | --- | ----- |
| `awcms_abac_decision_logs`                       | `sql/005_awcms_abac_access_control_schema.sql`                | yes | yes   |
| `awcms_abac_policies`                            | `sql/005_awcms_abac_access_control_schema.sql`                | yes | yes   |
| `awcms_abac_policy_versions`                     | `sql/432_awcms_abac_policy_version_counter.sql`               | yes | yes   |
| `awcms_access_assignments`                       | `sql/005_awcms_abac_access_control_schema.sql`                | yes | yes   |
| `awcms_access_policies`                          | `sql/102_awcms_access_policies_schema.sql`                    | yes | yes   |
| `awcms_access_policy_events`                     | `sql/102_awcms_access_policies_schema.sql`                    | yes | yes   |
| `awcms_audit_events`                             | `sql/007_awcms_audit_logging_schema.sql`                      | yes | yes   |
| `awcms_auth_providers`                           | `sql/025_awcms_oidc_sso_schema.sql`                           | yes | yes   |
| `awcms_bff_clients`                              | `sql/088_awcms_session_handoff_schema.sql`                    | yes | yes   |
| `awcms_blog_ad_placements`                       | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_ads`                                 | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_institutions`                        | `sql/131_awcms_blog_content_classification_dimensions.sql`    | yes | yes   |
| `awcms_blog_internal_tag_link_settings`          | `sql/039_awcms_blog_content_internal_tag_links_schema.sql`    | yes | yes   |
| `awcms_blog_menu_items`                          | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_menus`                               | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_pages`                               | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_post_institutions`                   | `sql/131_awcms_blog_content_classification_dimensions.sql`    | yes | yes   |
| `awcms_blog_post_terms`                          | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_posts`                               | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_redirects`                           | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_revisions`                           | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_settings`                            | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_templates`                           | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_terms`                               | `sql/035_awcms_blog_content_schema.sql`                       | yes | yes   |
| `awcms_blog_theme_settings`                      | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_blog_widgets`                             | `sql/037_awcms_blog_content_presentation_schema.sql`          | yes | yes   |
| `awcms_booking_reminder_intents`                 | `sql/284_awcms_booking_reminder_intents.sql`                  | yes | yes   |
| `awcms_booking_reservation_events`               | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_reservation_items`                | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_reservations`                     | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_resource_allocations`             | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_resource_blocks`                  | `sql/186_awcms_booking_availability.sql`                      | yes | yes   |
| `awcms_booking_resource_pools`                   | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_resource_units`                   | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_resources`                        | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_schedule_exceptions`              | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_schedules`                        | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_service_offerings`                | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_settings`                         | `sql/180_awcms_booking_schema.sql`                            | yes | yes   |
| `awcms_booking_staff_assignments`                | `sql/305_awcms_booking_staff_assignments.sql`                 | yes | yes   |
| `awcms_business_scope_assignment_events`         | `sql/027_awcms_business_scope_assignments_schema.sql`         | yes | yes   |
| `awcms_business_scope_assignments`               | `sql/027_awcms_business_scope_assignments_schema.sql`         | yes | yes   |
| `awcms_channel_account_assignments`              | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_account_capabilities`             | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_account_health`                   | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_accounts`                         | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_oauth_states`                     | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_provider_connections`             | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_provider_risk_acknowledgements`   | `sql/340_awcms_channel_provider_risk_acknowledgements.sql`    | yes | yes   |
| `awcms_channel_secrets`                          | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_channel_webhook_subscriptions`            | `sql/318_awcms_channel_accounts_schema.sql`                   | yes | yes   |
| `awcms_comments_abuse_events`                    | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_comments`                        | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_moderation_events`               | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_reply_subscriptions`             | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_reports`                         | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_settings`                        | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_comments_threads`                         | `sql/066_awcms_comments_schema.sql`                           | yes | yes   |
| `awcms_commerce_affiliate_commissions`           | `sql/921_awcms_commerce_affiliates_schema.sql`                | yes | yes   |
| `awcms_commerce_affiliates`                      | `sql/921_awcms_commerce_affiliates_schema.sql`                | yes | yes   |
| `awcms_commerce_attribute_definitions`           | `sql/960_awcms_commerce_attributes_schema.sql`                | yes | yes   |
| `awcms_commerce_booking_offering_link_resources` | `sql/1050_awcms_commerce_booking_offering_link_resources.sql` | yes | yes   |
| `awcms_commerce_booking_offering_links`          | `sql/1035_awcms_commerce_booking_links_schema.sql`            | yes | yes   |
| `awcms_commerce_booking_refund_decisions`        | `sql/1038_awcms_commerce_booking_refund_decisions.sql`        | yes | yes   |
| `awcms_commerce_booking_reschedules`             | `sql/1045_awcms_commerce_booking_reschedule.sql`              | yes | yes   |
| `awcms_commerce_booking_reservation_links`       | `sql/1035_awcms_commerce_booking_links_schema.sql`            | yes | yes   |
| `awcms_commerce_bundle_components`               | `sql/953_awcms_commerce_bundles_schema.sql`                   | yes | yes   |
| `awcms_commerce_campaign_recipients`             | `sql/929_awcms_commerce_campaigns_schema.sql`                 | yes | yes   |
| `awcms_commerce_campaigns`                       | `sql/929_awcms_commerce_campaigns_schema.sql`                 | yes | yes   |
| `awcms_commerce_cancellation_policies`           | `sql/1037_awcms_commerce_cancellation_policies.sql`           | yes | yes   |
| `awcms_commerce_cancellation_policy_windows`     | `sql/1037_awcms_commerce_cancellation_policies.sql`           | yes | yes   |
| `awcms_commerce_catalog_import_batches`          | `sql/964_awcms_commerce_catalog_import_batches.sql`           | yes | yes   |
| `awcms_commerce_categories`                      | `sql/901_awcms_commerce_schema.sql`                           | yes | yes   |
| `awcms_commerce_commission_attributed_sources`   | `sql/1052_awcms_commerce_commission_attributed_sources.sql`   | yes | yes   |
| `awcms_commerce_commission_settings`             | `sql/1030_awcms_commerce_commission_attribution_schema.sql`   | yes | yes   |
| `awcms_commerce_commission_staff_links`          | `sql/1030_awcms_commerce_commission_attribution_schema.sql`   | yes | yes   |
| `awcms_commerce_commission_submissions`          | `sql/1063_awcms_commerce_commission_submissions.sql`          | yes | yes   |
| `awcms_commerce_conversations`                   | `sql/927_awcms_commerce_conversations_schema.sql`             | yes | yes   |
| `awcms_commerce_courier_destinations`            | `sql/924_awcms_commerce_shipping_rates_schema.sql`            | yes | yes   |
| `awcms_commerce_crm_lead_links`                  | `sql/1069_awcms_commerce_crm_lead_links.sql`                  | yes | yes   |
| `awcms_commerce_customer_accounts`               | `sql/917_awcms_commerce_customer_accounts_schema.sql`         | yes | yes   |
| `awcms_commerce_customer_addresses`              | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_customer_otps`                   | `sql/917_awcms_commerce_customer_accounts_schema.sql`         | yes | yes   |
| `awcms_commerce_customer_sessions`               | `sql/917_awcms_commerce_customer_accounts_schema.sql`         | yes | yes   |
| `awcms_commerce_customer_subject_requests`       | `sql/1066_awcms_commerce_customer_subject_requests.sql`       | yes | yes   |
| `awcms_commerce_customers`                       | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_document_deliveries`             | `sql/965_awcms_commerce_document_deliveries_schema.sql`       | yes | yes   |
| `awcms_commerce_document_sequences`              | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_documents`                       | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_entitlements`                    | `sql/936_awcms_commerce_entitlements_schema.sql`              | yes | yes   |
| `awcms_commerce_expense_categories`              | `sql/990_awcms_commerce_expenses_schema.sql`                  | yes | yes   |
| `awcms_commerce_expenses`                        | `sql/990_awcms_commerce_expenses_schema.sql`                  | yes | yes   |
| `awcms_commerce_flash_sale_products`             | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_flash_sales`                     | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_held_sales`                      | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_loyalty_accounts`                | `sql/950_awcms_commerce_loyalty_schema.sql`                   | yes | yes   |
| `awcms_commerce_loyalty_ledger`                  | `sql/950_awcms_commerce_loyalty_schema.sql`                   | yes | yes   |
| `awcms_commerce_loyalty_programs`                | `sql/950_awcms_commerce_loyalty_schema.sql`                   | yes | yes   |
| `awcms_commerce_loyalty_redemption_settings`     | `sql/1010_awcms_commerce_loyalty_redemption_schema.sql`       | yes | yes   |
| `awcms_commerce_loyalty_redemptions`             | `sql/1010_awcms_commerce_loyalty_redemption_schema.sql`       | yes | yes   |
| `awcms_commerce_messages`                        | `sql/927_awcms_commerce_conversations_schema.sql`             | yes | yes   |
| `awcms_commerce_order_events`                    | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_order_item_components`           | `sql/954_awcms_commerce_bundles_order_snapshot.sql`           | yes | yes   |
| `awcms_commerce_order_items`                     | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_orders`                          | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_payment_allocations`             | `sql/940_awcms_commerce_payment_allocations_schema.sql`       | yes | yes   |
| `awcms_commerce_payment_confirmations`           | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_payment_events`                  | `sql/926_awcms_commerce_payment_gateway_schema.sql`           | yes | yes   |
| `awcms_commerce_payment_gateway_sessions`        | `sql/926_awcms_commerce_payment_gateway_schema.sql`           | yes | yes   |
| `awcms_commerce_popups`                          | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_product_attribute_values`        | `sql/960_awcms_commerce_attributes_schema.sql`                | yes | yes   |
| `awcms_commerce_product_deposit_policies`        | `sql/1036_awcms_commerce_product_deposit_policies.sql`        | yes | yes   |
| `awcms_commerce_product_images`                  | `sql/905_awcms_commerce_product_images_variants.sql`          | yes | yes   |
| `awcms_commerce_product_variants`                | `sql/905_awcms_commerce_product_images_variants.sql`          | yes | yes   |
| `awcms_commerce_products`                        | `sql/901_awcms_commerce_schema.sql`                           | yes | yes   |
| `awcms_commerce_protected_media_links`           | `sql/939_awcms_commerce_protected_media_links_schema.sql`     | yes | yes   |
| `awcms_commerce_push_delivery_attempts`          | `sql/1057_awcms_commerce_customer_push_outbox_schema.sql`     | yes | yes   |
| `awcms_commerce_push_devices`                    | `sql/1056_awcms_commerce_customer_push_devices_schema.sql`    | yes | yes   |
| `awcms_commerce_push_messages`                   | `sql/1057_awcms_commerce_customer_push_outbox_schema.sql`     | yes | yes   |
| `awcms_commerce_push_preferences`                | `sql/1056_awcms_commerce_customer_push_devices_schema.sql`    | yes | yes   |
| `awcms_commerce_quotation_versions`              | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_quotations`                      | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_refund_compensations`            | `sql/994_awcms_commerce_returns_schema.sql`                   | yes | yes   |
| `awcms_commerce_refunds`                         | `sql/994_awcms_commerce_returns_schema.sql`                   | yes | yes   |
| `awcms_commerce_register_close_lines`            | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_register_close_requests`         | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_register_corrections`            | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_register_movements`              | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_register_sessions`               | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_registers`                       | `sql/970_awcms_commerce_register_schema.sql`                  | yes | yes   |
| `awcms_commerce_report_booking_orders`           | `sql/1047_awcms_commerce_booking_revenue_projection.sql`      | yes | yes   |
| `awcms_commerce_report_booking_restated`         | `sql/1047_awcms_commerce_booking_revenue_projection.sql`      | yes | yes   |
| `awcms_commerce_report_cash_up_tenders`          | `sql/998_awcms_commerce_operational_reports_schema.sql`       | yes | yes   |
| `awcms_commerce_report_expense_daily`            | `sql/998_awcms_commerce_operational_reports_schema.sql`       | yes | yes   |
| `awcms_commerce_report_loyalty_daily`            | `sql/998_awcms_commerce_operational_reports_schema.sql`       | yes | yes   |
| `awcms_commerce_report_retention_customers`      | `sql/1020_awcms_commerce_retention_projection_schema.sql`     | yes | yes   |
| `awcms_commerce_report_retention_restated`       | `sql/1020_awcms_commerce_retention_projection_schema.sql`     | yes | yes   |
| `awcms_commerce_report_returns_daily`            | `sql/945_awcms_commerce_returns_report_schema.sql`            | yes | yes   |
| `awcms_commerce_report_stored_value_daily`       | `sql/998_awcms_commerce_operational_reports_schema.sql`       | yes | yes   |
| `awcms_commerce_report_tender_daily`             | `sql/998_awcms_commerce_operational_reports_schema.sql`       | yes | yes   |
| `awcms_commerce_return_lines`                    | `sql/994_awcms_commerce_returns_schema.sql`                   | yes | yes   |
| `awcms_commerce_returns`                         | `sql/994_awcms_commerce_returns_schema.sql`                   | yes | yes   |
| `awcms_commerce_reviews`                         | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_sales_by_category`               | `sql/933_awcms_commerce_reporting_projections_schema.sql`     | yes | yes   |
| `awcms_commerce_sales_by_product`                | `sql/933_awcms_commerce_reporting_projections_schema.sql`     | yes | yes   |
| `awcms_commerce_sales_daily`                     | `sql/933_awcms_commerce_reporting_projections_schema.sql`     | yes | yes   |
| `awcms_commerce_segment_versions`                | `sql/1001_awcms_commerce_segments_schema.sql`                 | yes | yes   |
| `awcms_commerce_segments`                        | `sql/1001_awcms_commerce_segments_schema.sql`                 | yes | yes   |
| `awcms_commerce_shipping_rates`                  | `sql/924_awcms_commerce_shipping_rates_schema.sql`            | yes | yes   |
| `awcms_commerce_sliders`                         | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_store_settings`                  | `sql/910_awcms_commerce_store_settings.sql`                   | yes | yes   |
| `awcms_commerce_stored_value_accounts`           | `sql/985_awcms_commerce_stored_value_schema.sql`              | yes | yes   |
| `awcms_commerce_stored_value_ledger`             | `sql/985_awcms_commerce_stored_value_schema.sql`              | yes | yes   |
| `awcms_commerce_stored_value_programs`           | `sql/985_awcms_commerce_stored_value_schema.sql`              | yes | yes   |
| `awcms_commerce_testimonials`                    | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_vouchers`                        | `sql/909_awcms_commerce_marketing_schema.sql`                 | yes | yes   |
| `awcms_commerce_webhook_endpoints`               | `sql/926_awcms_commerce_payment_gateway_schema.sql`           | yes | yes   |
| `awcms_commerce_whatsapp_delivery_attempts`      | `sql/925_awcms_commerce_whatsapp_outbox_otp_channel.sql`      | yes | yes   |
| `awcms_commerce_whatsapp_messages`               | `sql/925_awcms_commerce_whatsapp_outbox_otp_channel.sql`      | yes | yes   |
| `awcms_commerce_wishlists`                       | `sql/913_awcms_commerce_customers_orders_schema.sql`          | yes | yes   |
| `awcms_commerce_work_order_events`               | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_commerce_work_orders`                     | `sql/980_awcms_commerce_documents_schema.sql`                 | yes | yes   |
| `awcms_contact_link_evidence`                    | `sql/464_awcms_contact_link_evidence_schema.sql`              | yes | yes   |
| `awcms_crm_follow_up_notifications`              | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_rule_revisions`             | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_rules`                      | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_settings`                   | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_stop_signals`               | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_task_actions`               | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_follow_up_tasks`                      | `sql/369_awcms_crm_follow_up_schema.sql`                      | yes | yes   |
| `awcms_crm_lead_assignments`                     | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_lead_contact_points`                  | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_lead_conversions`                     | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_lead_merges`                          | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_lead_milestones`                      | `sql/800_awcms_crm_milestones.sql`                            | yes | yes   |
| `awcms_crm_lead_notes`                           | `sql/790_awcms_crm_lead_notes.sql`                            | yes | yes   |
| `awcms_crm_lead_source_touches`                  | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_lead_transitions`                     | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_leads`                                | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_leads_settings`                       | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_milestone_types`                      | `sql/800_awcms_crm_milestones.sql`                            | yes | yes   |
| `awcms_crm_pipeline_revisions`                   | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_pipeline_stages`                      | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_pipeline_transitions`                 | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_crm_pipelines`                            | `sql/342_awcms_crm_leads_schema.sql`                          | yes | yes   |
| `awcms_data_lifecycle_archive_manifests`         | `sql/055_awcms_data_lifecycle_schema.sql`                     | yes | yes   |
| `awcms_data_lifecycle_cursors`                   | `sql/055_awcms_data_lifecycle_schema.sql`                     | yes | yes   |
| `awcms_data_lifecycle_legal_holds`               | `sql/055_awcms_data_lifecycle_schema.sql`                     | yes | yes   |
| `awcms_data_lifecycle_runs`                      | `sql/055_awcms_data_lifecycle_schema.sql`                     | yes | yes   |
| `awcms_delegated_access_grants`                  | `sql/117_awcms_delegated_access.sql`                          | yes | yes   |
| `awcms_domain_event_activity_daily`              | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_domain_event_consumer_effects`            | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_domain_event_consumer_state`              | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_domain_event_deliveries`                  | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_domain_event_replays`                     | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_domain_events`                            | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_edge_cache_purges`                        | `sql/068_awcms_edge_cache_purge_queue.sql`                    | yes | yes   |
| `awcms_email_delivery_attempts`                  | `sql/014_awcms_email_schema.sql`                              | yes | yes   |
| `awcms_email_messages`                           | `sql/014_awcms_email_schema.sql`                              | yes | yes   |
| `awcms_email_provider_events`                    | `sql/379_awcms_email_provider_events_quarantine.sql`          | yes | yes   |
| `awcms_email_sender_dns_evidence`                | `sql/461_awcms_email_sender_dns_evidence.sql`                 | yes | yes   |
| `awcms_email_sender_policies`                    | `sql/346_awcms_email_sender_routing.sql`                      | yes | yes   |
| `awcms_email_suppression_list`                   | `sql/014_awcms_email_schema.sql`                              | yes | yes   |
| `awcms_email_templates`                          | `sql/014_awcms_email_schema.sql`                              | yes | yes   |
| `awcms_email_test_recipients`                    | `sql/468_awcms_email_test_send.sql`                           | yes | yes   |
| `awcms_email_worker_categories`                  | `sql/410_awcms_email_worker_categories_allow_list.sql`        | no  | no    |
| `awcms_engagement_source_domains`                | `sql/325_awcms_website_engagement_schema.sql`                 | yes | yes   |
| `awcms_engagement_sources`                       | `sql/325_awcms_website_engagement_schema.sql`                 | yes | yes   |
| `awcms_engagement_submissions`                   | `sql/325_awcms_website_engagement_schema.sql`                 | yes | yes   |
| `awcms_entitlements`                             | `sql/109_awcms_entitlement_schema.sql`                        | no  | no    |
| `awcms_external_identities`                      | `sql/025_awcms_oidc_sso_schema.sql`                           | yes | yes   |
| `awcms_form_drafts`                              | `sql/062_awcms_form_drafts_schema.sql`                        | yes | yes   |
| `awcms_hr_attendance_corrections`                | `sql/198_awcms_hr_attendance_schema.sql`                      | yes | yes   |
| `awcms_hr_attendance_events`                     | `sql/198_awcms_hr_attendance_schema.sql`                      | yes | yes   |
| `awcms_hr_attendance_location_evidence`          | `sql/306_awcms_hr_geolocation_evidence.sql`                   | yes | yes   |
| `awcms_hr_commission_accruals`                   | `sql/188_awcms_hr_commission_accruals_schema.sql`             | yes | yes   |
| `awcms_hr_commission_intake_settings`            | `sql/316_awcms_hr_commission_intake.sql`                      | yes | yes   |
| `awcms_hr_commission_intents`                    | `sql/316_awcms_hr_commission_intake.sql`                      | yes | yes   |
| `awcms_hr_commission_rules`                      | `sql/182_awcms_hr_commission_rules_schema.sql`                | yes | yes   |
| `awcms_hr_commission_transitions`                | `sql/188_awcms_hr_commission_accruals_schema.sql`             | yes | yes   |
| `awcms_hr_employment_terms`                      | `sql/176_awcms_hr_workforce_schema.sql`                       | yes | yes   |
| `awcms_hr_employments`                           | `sql/176_awcms_hr_workforce_schema.sql`                       | yes | yes   |
| `awcms_hr_geofences`                             | `sql/306_awcms_hr_geolocation_evidence.sql`                   | yes | yes   |
| `awcms_hr_geolocation_notice_acknowledgements`   | `sql/306_awcms_hr_geolocation_evidence.sql`                   | yes | yes   |
| `awcms_hr_geolocation_notices`                   | `sql/306_awcms_hr_geolocation_evidence.sql`                   | yes | yes   |
| `awcms_hr_geolocation_settings`                  | `sql/306_awcms_hr_geolocation_evidence.sql`                   | yes | yes   |
| `awcms_hr_shift_assignments`                     | `sql/184_awcms_hr_shifts_schema.sql`                          | yes | yes   |
| `awcms_hr_shift_templates`                       | `sql/184_awcms_hr_shifts_schema.sql`                          | yes | yes   |
| `awcms_hr_workforce_settings`                    | `sql/176_awcms_hr_workforce_schema.sql`                       | yes | yes   |
| `awcms_idempotency_keys`                         | `sql/009_awcms_domain_event_runtime_schema.sql`               | yes | yes   |
| `awcms_identities`                               | `sql/004_awcms_identity_login_schema.sql`                     | yes | yes   |
| `awcms_identity_mfa_factors`                     | `sql/024_awcms_mfa_totp_schema.sql`                           | yes | yes   |
| `awcms_identity_mfa_recovery_codes`              | `sql/024_awcms_mfa_totp_schema.sql`                           | yes | yes   |
| `awcms_idn_admin_regions`                        | `sql/080_awcms_idn_admin_regions_schema.sql`                  | no  | no    |
| `awcms_idn_population_datasets`                  | `sql/882_awcms_idn_population_stats.sql`                      | no  | no    |
| `awcms_idn_population_stats`                     | `sql/882_awcms_idn_population_stats.sql`                      | no  | no    |
| `awcms_idn_region_datasets`                      | `sql/080_awcms_idn_admin_regions_schema.sql`                  | no  | no    |
| `awcms_inbox_activity`                           | `sql/382_awcms_omnichannel_inbox_schema.sql`                  | yes | yes   |
| `awcms_inbox_conversation_tags`                  | `sql/382_awcms_omnichannel_inbox_schema.sql`                  | yes | yes   |
| `awcms_inbox_conversations`                      | `sql/382_awcms_omnichannel_inbox_schema.sql`                  | yes | yes   |
| `awcms_inbox_notes`                              | `sql/600_awcms_inbox_notes.sql`                               | yes | yes   |
| `awcms_inbox_sla_policies`                       | `sql/382_awcms_omnichannel_inbox_schema.sql`                  | yes | yes   |
| `awcms_inbox_sla_summaries`                      | `sql/474_awcms_inbox_sla_daily_summaries.sql`                 | yes | yes   |
| `awcms_inbox_tags`                               | `sql/382_awcms_omnichannel_inbox_schema.sql`                  | yes | yes   |
| `awcms_inventory_balances`                       | `sql/169_awcms_inventory_schema.sql`                          | yes | yes   |
| `awcms_inventory_locations`                      | `sql/169_awcms_inventory_schema.sql`                          | yes | yes   |
| `awcms_inventory_low_stock_signals`              | `sql/169_awcms_inventory_schema.sql`                          | yes | yes   |
| `awcms_inventory_movements`                      | `sql/169_awcms_inventory_schema.sql`                          | yes | yes   |
| `awcms_inventory_settings`                       | `sql/169_awcms_inventory_schema.sql`                          | yes | yes   |
| `awcms_invitation_policies`                      | `sql/106_awcms_identity_invitations_schema.sql`               | yes | yes   |
| `awcms_invitations`                              | `sql/106_awcms_identity_invitations_schema.sql`               | yes | yes   |
| `awcms_machine_credentials`                      | `sql/082_awcms_identity_machine_credentials_schema.sql`       | yes | yes   |
| `awcms_media_library_tenant_state`               | `sql/053_awcms_media_library_tenant_state_schema.sql`         | yes | yes   |
| `awcms_mfa_challenges`                           | `sql/024_awcms_mfa_totp_schema.sql`                           | yes | yes   |
| `awcms_module_dependencies`                      | `sql/008_awcms_module_management_schema.sql`                  | no  | no    |
| `awcms_module_health_checks`                     | `sql/008_awcms_module_management_schema.sql`                  | no  | no    |
| `awcms_module_jobs`                              | `sql/008_awcms_module_management_schema.sql`                  | no  | no    |
| `awcms_module_navigation`                        | `sql/008_awcms_module_management_schema.sql`                  | no  | no    |
| `awcms_module_settings`                          | `sql/008_awcms_module_management_schema.sql`                  | yes | yes   |
| `awcms_modules`                                  | `sql/001_awcms_foundation_schema.sql`                         | no  | no    |
| `awcms_news_media_objects`                       | `sql/041_awcms_news_media_object_registry_schema.sql`         | yes | yes   |
| `awcms_news_portal_ad_placements`                | `sql/045_awcms_news_portal_ad_placements_schema.sql`          | yes | yes   |
| `awcms_news_portal_homepage_sections`            | `sql/044_awcms_news_portal_homepage_sections_schema.sql`      | yes | yes   |
| `awcms_newsletter_subscribers`                   | `sql/139_awcms_newsletter_schema.sql`                         | yes | yes   |
| `awcms_object_sync_queue`                        | `sql/012_awcms_object_sync_queue_schema.sql`                  | yes | yes   |
| `awcms_offices`                                  | `sql/002_awcms_tenant_office_schema.sql`                      | yes | yes   |
| `awcms_oidc_auth_requests`                       | `sql/025_awcms_oidc_sso_schema.sql`                           | yes | yes   |
| `awcms_omes_ai_egress_approvals`                 | `sql/160_awcms_omes_ai_privacy_schema.sql`                    | yes | yes   |
| `awcms_omes_ai_privacy_posture`                  | `sql/160_awcms_omes_ai_privacy_schema.sql`                    | yes | yes   |
| `awcms_omes_audit_projections`                   | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_backup_snapshots`                    | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_deployments`                         | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_enrollments`                         | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_health_snapshots`                    | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_hermes_orchestration_events`         | `sql/163_awcms_omes_hermes_orchestration_schema.sql`          | yes | yes   |
| `awcms_omes_hermes_orchestration_trees`          | `sql/163_awcms_omes_hermes_orchestration_schema.sql`          | yes | yes   |
| `awcms_omes_jobs`                                | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_operation_requests`                  | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_repository_progress`                 | `sql/166_awcms_omes_repository_progress_schema.sql`           | yes | yes   |
| `awcms_omes_repository_progress_config`          | `sql/166_awcms_omes_repository_progress_schema.sql`           | yes | yes   |
| `awcms_omes_servers`                             | `sql/154_awcms_omes_control_schema.sql`                       | yes | yes   |
| `awcms_omes_worker_nonces`                       | `sql/159_awcms_omes_control_worker_ingestion.sql`             | yes | yes   |
| `awcms_omes_worker_results`                      | `sql/159_awcms_omes_control_worker_ingestion.sql`             | yes | yes   |
| `awcms_partner_managed_tenants`                  | `sql/116_awcms_partners.sql`                                  | yes | yes   |
| `awcms_partners`                                 | `sql/116_awcms_partners.sql`                                  | yes | yes   |
| `awcms_passkey_challenges`                       | `sql/472_awcms_principal_passkeys.sql`                        | yes | yes   |
| `awcms_password_reset_tokens`                    | `sql/073_awcms_identity_password_reset_schema.sql`            | yes | yes   |
| `awcms_permissions`                              | `sql/005_awcms_abac_access_control_schema.sql`                | no  | no    |
| `awcms_plan_entitlements`                        | `sql/109_awcms_entitlement_schema.sql`                        | no  | no    |
| `awcms_plans`                                    | `sql/109_awcms_entitlement_schema.sql`                        | no  | no    |
| `awcms_principal_mfa_factors`                    | `sql/114_awcms_principal_mfa.sql`                             | no  | no    |
| `awcms_principal_mfa_recovery_codes`             | `sql/114_awcms_principal_mfa.sql`                             | no  | no    |
| `awcms_principal_passkeys`                       | `sql/472_awcms_principal_passkeys.sql`                        | no  | no    |
| `awcms_principal_preferences`                    | `sql/128_awcms_principal_preferences.sql`                     | no  | no    |
| `awcms_principals`                               | `sql/112_awcms_principals.sql`                                | no  | no    |
| `awcms_procurement_document_events`              | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_document_lines`               | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_document_movements`           | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_documents`                    | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_settings`                     | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_supplier_identifiers`         | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_supplier_labels`              | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_procurement_suppliers`                    | `sql/174_awcms_procurement_schema.sql`                        | yes | yes   |
| `awcms_profile_entity_links`                     | `sql/003_awcms_central_profile_schema.sql`                    | yes | yes   |
| `awcms_profile_identifiers`                      | `sql/003_awcms_central_profile_schema.sql`                    | yes | yes   |
| `awcms_profiles`                                 | `sql/003_awcms_central_profile_schema.sql`                    | yes | yes   |
| `awcms_public_form_challenge_burns`              | `sql/470_awcms_public_form_challenge_burns.sql`               | no  | no    |
| `awcms_push_delivery_attempts`                   | `sql/093_awcms_push_delivery_schema.sql`                      | yes | yes   |
| `awcms_push_messages`                            | `sql/093_awcms_push_delivery_schema.sql`                      | yes | yes   |
| `awcms_push_subscriptions`                       | `sql/093_awcms_push_delivery_schema.sql`                      | yes | yes   |
| `awcms_registration_requests`                    | `sql/074_awcms_identity_self_registration_schema.sql`         | yes | yes   |
| `awcms_reporting_export_runs`                    | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_projection_cursors`             | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_projection_metrics`             | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_projection_state`               | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_rebuild_runs`                   | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_reconciliation_runs`            | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_reporting_scheduled_exports`              | `sql/015_awcms_reporting_projections_schema.sql`              | yes | yes   |
| `awcms_role_permissions`                         | `sql/005_awcms_abac_access_control_schema.sql`                | yes | yes   |
| `awcms_roles`                                    | `sql/005_awcms_abac_access_control_schema.sql`                | yes | yes   |
| `awcms_schema_migrations`                        | `sql/001_awcms_foundation_schema.sql`                         | no  | no    |
| `awcms_sensitive_read_windows`                   | `sql/224_awcms_sensitive_read_windows.sql`                    | yes | yes   |
| `awcms_seo_not_found_observations`               | `sql/060_awcms_seo_distribution_redirect_schema.sql`          | yes | yes   |
| `awcms_seo_redirect_settings`                    | `sql/060_awcms_seo_distribution_redirect_schema.sql`          | yes | yes   |
| `awcms_seo_redirects`                            | `sql/060_awcms_seo_distribution_redirect_schema.sql`          | yes | yes   |
| `awcms_seo_tenant_settings`                      | `sql/057_awcms_seo_distribution_config_schema.sql`            | yes | yes   |
| `awcms_session_handoff_codes`                    | `sql/088_awcms_session_handoff_schema.sql`                    | yes | yes   |
| `awcms_sessions`                                 | `sql/004_awcms_identity_login_schema.sql`                     | yes | yes   |
| `awcms_setup_state`                              | `sql/006_awcms_setup_wizard_schema.sql`                       | no  | no    |
| `awcms_sidebar_menu_items`                       | `sql/071_awcms_sidebar_menu_schema.sql`                       | yes | yes   |
| `awcms_sidebar_menu_types`                       | `sql/071_awcms_sidebar_menu_schema.sql`                       | yes | yes   |
| `awcms_site_profile`                             | `sql/135_awcms_site_profile_schema.sql`                       | yes | yes   |
| `awcms_site_search_documents`                    | `sql/064_awcms_site_search_schema.sql`                        | yes | yes   |
| `awcms_site_search_index_failures`               | `sql/064_awcms_site_search_schema.sql`                        | yes | yes   |
| `awcms_site_search_index_runs`                   | `sql/064_awcms_site_search_schema.sql`                        | yes | yes   |
| `awcms_site_search_query_log`                    | `sql/064_awcms_site_search_schema.sql`                        | yes | yes   |
| `awcms_site_search_settings`                     | `sql/064_awcms_site_search_schema.sql`                        | yes | yes   |
| `awcms_social_publications`                      | `sql/330_awcms_social_publishing_schema.sql`                  | yes | yes   |
| `awcms_social_publish_attempts`                  | `sql/330_awcms_social_publishing_schema.sql`                  | yes | yes   |
| `awcms_social_publish_jobs`                      | `sql/330_awcms_social_publishing_schema.sql`                  | yes | yes   |
| `awcms_social_publish_rules`                     | `sql/330_awcms_social_publishing_schema.sql`                  | yes | yes   |
| `awcms_social_publishing_settings`               | `sql/330_awcms_social_publishing_schema.sql`                  | yes | yes   |
| `awcms_sod_conflict_evaluations`                 | `sql/029_awcms_sod_schema.sql`                                | yes | yes   |
| `awcms_sod_conflict_exceptions`                  | `sql/029_awcms_sod_schema.sql`                                | yes | yes   |
| `awcms_subject_requests`                         | `sql/125_awcms_subject_requests.sql`                          | yes | yes   |
| `awcms_sync_aggregate_versions`                  | `sql/011_awcms_sync_storage_conflict_schema.sql`              | yes | yes   |
| `awcms_sync_conflicts`                           | `sql/011_awcms_sync_storage_conflict_schema.sql`              | yes | yes   |
| `awcms_sync_inbox`                               | `sql/010_awcms_sync_storage_outbox_inbox_schema.sql`          | yes | yes   |
| `awcms_sync_nodes`                               | `sql/010_awcms_sync_storage_outbox_inbox_schema.sql`          | yes | yes   |
| `awcms_sync_push_batches`                        | `sql/010_awcms_sync_storage_outbox_inbox_schema.sql`          | yes | yes   |
| `awcms_tax_rule_versions`                        | `sql/171_awcms_tax_rule_versions_schema.sql`                  | yes | yes   |
| `awcms_tax_snapshots`                            | `sql/172_awcms_tax_snapshots_schema.sql`                      | yes | yes   |
| `awcms_telegram_bindings`                        | `sql/216_awcms_telegram_delivery_schema.sql`                  | yes | yes   |
| `awcms_telegram_delivery_attempts`               | `sql/216_awcms_telegram_delivery_schema.sql`                  | yes | yes   |
| `awcms_telegram_engagement_consents`             | `sql/350_awcms_telegram_engagement_schema.sql`                | yes | yes   |
| `awcms_telegram_engagement_contacts`             | `sql/350_awcms_telegram_engagement_schema.sql`                | yes | yes   |
| `awcms_telegram_engagement_endpoints`            | `sql/350_awcms_telegram_engagement_schema.sql`                | yes | yes   |
| `awcms_telegram_engagement_inbound`              | `sql/350_awcms_telegram_engagement_schema.sql`                | yes | yes   |
| `awcms_telegram_engagement_messages`             | `sql/350_awcms_telegram_engagement_schema.sql`                | yes | yes   |
| `awcms_telegram_link_codes`                      | `sql/216_awcms_telegram_delivery_schema.sql`                  | yes | yes   |
| `awcms_telegram_messages`                        | `sql/216_awcms_telegram_delivery_schema.sql`                  | yes | yes   |
| `awcms_telegram_settings`                        | `sql/216_awcms_telegram_delivery_schema.sql`                  | yes | yes   |
| `awcms_tenant_auth_policies`                     | `sql/025_awcms_oidc_sso_schema.sql`                           | yes | yes   |
| `awcms_tenant_domains`                           | `sql/046_awcms_tenant_domain_schema.sql`                      | yes | yes   |
| `awcms_tenant_entitlements`                      | `sql/109_awcms_entitlement_schema.sql`                        | yes | yes   |
| `awcms_tenant_mfa_policies`                      | `sql/024_awcms_mfa_totp_schema.sql`                           | yes | yes   |
| `awcms_tenant_modules`                           | `sql/008_awcms_module_management_schema.sql`                  | yes | yes   |
| `awcms_tenant_settings`                          | `sql/002_awcms_tenant_office_schema.sql`                      | yes | yes   |
| `awcms_tenant_status_transitions`                | `sql/092_awcms_tenant_lifecycle.sql`                          | yes | yes   |
| `awcms_tenant_subscriptions`                     | `sql/109_awcms_entitlement_schema.sql`                        | yes | yes   |
| `awcms_tenant_users`                             | `sql/004_awcms_identity_login_schema.sql`                     | yes | yes   |
| `awcms_tenants`                                  | `sql/002_awcms_tenant_office_schema.sql`                      | no  | no    |
| `awcms_theming_config_versions`                  | `sql/033_awcms_theming_config_schema.sql`                     | yes | yes   |
| `awcms_theming_preview_sessions`                 | `sql/033_awcms_theming_config_schema.sql`                     | yes | yes   |
| `awcms_theming_tenant_state`                     | `sql/033_awcms_theming_config_schema.sql`                     | yes | yes   |
| `awcms_user_group_members`                       | `sql/104_awcms_user_groups_schema.sql`                        | yes | yes   |
| `awcms_user_groups`                              | `sql/104_awcms_user_groups_schema.sql`                        | yes | yes   |
| `awcms_visit_events`                             | `sql/050_awcms_visitor_analytics_schema.sql`                  | yes | yes   |
| `awcms_visitor_daily_rollups`                    | `sql/050_awcms_visitor_analytics_schema.sql`                  | yes | yes   |
| `awcms_visitor_sessions`                         | `sql/050_awcms_visitor_analytics_schema.sql`                  | yes | yes   |
| `awcms_whatsapp_consents`                        | `sql/178_awcms_whatsapp_delivery_schema.sql`                  | yes | yes   |
| `awcms_whatsapp_delivery_attempts`               | `sql/178_awcms_whatsapp_delivery_schema.sql`                  | yes | yes   |
| `awcms_whatsapp_messages`                        | `sql/178_awcms_whatsapp_delivery_schema.sql`                  | yes | yes   |
| `awcms_whatsapp_meta_sender_signals`             | `sql/365_awcms_whatsapp_meta_sender_binding.sql`              | yes | yes   |
| `awcms_whatsapp_meta_templates`                  | `sql/365_awcms_whatsapp_meta_sender_binding.sql`              | yes | yes   |
| `awcms_whatsapp_sender_policies`                 | `sql/322_awcms_whatsapp_sender_routing.sql`                   | yes | yes   |
| `awcms_whatsapp_service_windows`                 | `sql/365_awcms_whatsapp_meta_sender_binding.sql`              | yes | yes   |
| `awcms_whatsapp_suppressions`                    | `sql/178_awcms_whatsapp_delivery_schema.sql`                  | yes | yes   |
| `awcms_whatsapp_webhook_receipts`                | `sql/365_awcms_whatsapp_meta_sender_binding.sql`              | yes | yes   |
| `awcms_workflow_decisions`                       | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_definitions`                     | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_delegations`                     | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_instances`                       | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_join_arrivals`                   | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_task_assignments`                | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |
| `awcms_workflow_tasks`                           | `sql/013_awcms_workflow_approval_schema.sql`                  | yes | yes   |

### Tests

| Directory     | Test files |
| ------------- | ---------- |
| `(root)`      | 910        |
| `e2e`         | 37         |
| `integration` | 359        |
| `unit`        | 2          |

### Routes

| Surface         | Files |
| --------------- | ----- |
| `/api/v1/**`    | 844   |
| `/admin/**`     | 141   |
| publik / anonim | 31    |

<!-- END GENERATED: repo-inventory -->

## Catatan non-generated

- **Penomoran migrasi** sekuensial mulai `001`. Namespace `900+` untuk jalur
  aplikasi-turunan **sudah dicabut** ([ADR-0034](../adr/0034-awcms-family-direct-use-templates-and-derived-pathway-removal.md)):
  modul domain/website ditambahkan langsung ke `src/modules/` dan migrasinya
  melanjutkan penomoran yang sama.
- **Tabel RLS-free** di tabel di atas (kolom `RLS` = tidak) adalah tabel GLOBAL
  by design — ledger migrasi, registry modul, katalog permission, registry
  tenant, singleton setup state, dan dataset wilayah global. Daftar berikut
  otoritatifnya ada di `GLOBAL_TABLE_FORBIDDEN_PRIVILEGES`
  (`scripts/security-readiness.ts`), yang juga menyatakan privilege mana yang
  DILARANG dipegang `awcms_app` atas masing-masing. Tak ada tabel bisnis yang
  boleh masuk ke sana.
- **Snapshot GitHub** (issue/label/milestone) **tidak ada** di repo ini —
  `docs/awcms/github/` belum pernah dikomit. Untuk state tracker, query `gh`
  langsung; lihat skill `awcms-github-snapshot`, yang berupa spesifikasi
  target, bukan tugas yang bisa dijalankan.

## Lihat juga

- [`../ARCHITECTURE.md`](../ARCHITECTURE.md) — penjelasan per-subsistem atas apa yang ada di kode.
- [`../PROJECT_STATE.md`](../PROJECT_STATE.md) — state proyek + backlog (titik-lanjut).
- [`deployment-profiles.md`](deployment-profiles.md) — model dua-peran basis data dan penegakan RLS.
