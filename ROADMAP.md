# Roadmap

| Milestone | Needs | Deliverable and acceptance | Status |
|---|---|---|---|
| 0 Research | Empty repo, publisher access | Research report, verified viable sources, real cross-reference audit and hosting proposal | Conditionally approved |
| 1 Canon | Translation decision, source ZIP | Pinned input, lossless parsing, complete 73-book and additions fixtures, reproducible report | Approved and pushed by owner |
| 2 Reader | Validated chapters | Responsive chapter reader with preferences, direct URLs and saved position, checked in browser | Critical reader checks passed |
| 3 References | Verified versification | Mapping, rejected rows report, once-per-pair graph and both-endpoint indexes | Verified locally, ready for review |
| 4 Study UI | Reader and reference graph | Previews, filters and multi-jump return history with Numbers-to-John browser test | Planned |
| 5 Search and personal study | Stable navigation and schemas | Worker search, local study tools and tested backup round-trip | Planned |
| 6 Theology | Editorial workflow and research access | At least 100 researched candidates, publishable reviewed records and typology mode | Planned |
| 7 Catholic study | Rights and reviewers | Catechism, Fathers and deuterocanonical expansion with cited claims and compact presentation | Planned |
| 8 Release | Regression suite and public Pages settings | HTTPS deployment, direct-route smoke, tested accessibility and measured budgets | Planned |
| 9 Optional | Stable release | Scope review for offline, translations, plans and visualisation | Deferred |

## Risk register

| Risk | Consequence | Mitigation and verification |
|---|---|---|
| Copyright and source drift | Dataset takedown or unattributed redistribution | Pin exact artefacts, record rights per file, quarantine unknowns and check notices in CI |
| Canon or formatting loss | Scripture incomplete or changed | Compare against pinned source, check additions and chapter inventory, and run editorial spot checks |
| Numbered verse mismatch | Valid link shows wrong passage | Versioned rules, semantic fixtures and explicit reject reports |
| Theological overclaim | Misleading presentation | Assess each claim, require named reviewers for featured interpretations and keep evidence axes separate |
| Duplicate/imported ranking distortion | Inflated statistics or clutter | Count pair and directional rows separately, preserve votes per source and prioritise curated entries |
| Scope and long-term upkeep | Unmaintainable project | One static build, compact adapters and milestone regressions |
| Performance and hosting limits | Slow startup or throttling | Measure real budgets, shard datasets and log Pages build and transfer sizes |
| Accessibility regressions | Barrier to reading and study | Keyboard and mobile Playwright cases plus manual screen reader and reflow review |
| Local data loss | Lost notes or progress | Tested versioned backup and restore and clear browser-local explanation |

Open decisions are the WEBC launch edition and canon 825 review, qualified human review arrangements for theological content, and confirmation of MIT for new code.
