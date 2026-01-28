# Components Inventory v1

## 1. Cards (The core building block)
- **Service Card**:
    - **Usage**: Main Dashboard list.
    - **Elements**: 
        - Title (L)
        - URL (L, Subtext)
        - Status Badge (R)
        - Action Button (R, Outline)
- **Metric Card**:
    - **Usage**: Service Detail.
    - **Elements**: Icon, Label (Resources), Value (Low/Medium/High).

## 2. Badges (Status Indicators)
- **Pill Shape**: Fully rounded.
- **Content**: Solid color dot + Text Label.
- **Example**: `[● Healthy]` (Green bg, Dark Green text).

## 3. Wizard Step
- **Layout**: Centered modal on backdrop.
- **Elements**:
    - Progress Dots (Top).
    - Headline (Center).
    - Big Selectable Cards (Options).
    - Navigation Buttons (Bottom: "Back" Ghost, "Next" Solid).

## 4. Timeline Item
- **Usage**: Service Detail activity feed.
- **Structure**:
    - Vertical line (dashed).
    - Dot (Color encoded by event type).
    - Timestamp (Relative, e.g., "2m ago").
    - Message ("Deployment Successful").

## 5. Panic Panel (Human Error Analysis)
- **Usage**: Only when status is Red.
- **Style**: Red border, light red background.
- **Content**:
    - "It looks like..." (Human diagnosis).
    - "Possible cause..." (Simplified reason).
    - Quick Actions (Buttons).
