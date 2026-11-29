
Refactor game logic. Treat below as a description of how it should flow in general but not as strict, explicit requiments. You can change names, props, etc. if there is a clear better option. Refactor unit tests so that none of the existing tests are gone.

When the set/strategy is set/changed on the UI, a method should be called to the new implementation of the Strategy interface: Init(). Init's output should include:
- Units[]
-- Unit Name
-- Items/Components[] (6) NOTE: the first 3 are shown on the screens unit section but all 6 are shown on the suggested items modal

There should be an interface for GameState. It should include:
- Round
-- stage
-- players remaining
-- Flags
--- randomized items
--- interest disabled
- Player
-- level
-- gold
-- HP
-- XP
-- reforger count
-- benched_components[]
-- benched_items[]
-- units[]
--- unit name
--- level: 1/2/3
--- items/components[] (max 3)

Strategy interface should have a method: RefreshSuggestions that takes in the current GameState and return a StrategicSuggestions. StrategicSuggestions should include:
- Actions[]
- Strategy[]
- Positioning[]
- Traits[]
-- TraitName
-- Max #
-- Current #

RefreshSuggestions should be called every time a change is made, such as player level up, item placed on unit, item added to bench, stage change, level change, player change, gold change, HP change, etc.


