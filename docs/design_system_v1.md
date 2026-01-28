# Design System v1 (ProxGuard)

## 1. Core Principles
- **Built for Humans**: No technical jargon visible by default.
- **Reassurance First**: Status indicators are prominent. Green means safe.
- **Clean & Calm**: White space, rounded corners, soft shadows.

## 2. Color Tokens

### Primary Brand
- **Primary Blue**: `#2563EB` (Action buttons, Links)
- **Background**: `#F8FAFC` (Calm light grey)
- **Surface**: `#FFFFFF` (Cards, Panels)

### Status Colors (Critical)
- **Success (Green)**: `#059669` (Healthy, Online, Secured)
- **Warning (Yellow)**: `#D97706` (Degraded, High Usage, Restarting)
- **Error (Red)**: `#DC2626` (Stopped, Failed, Crash)
- **Neutral (Grey)**: `#64748B` (Stopped by User, Pending)

## 3. Typography
- **Font Family**: Inter (System UI fallback).
- **Headlines**: Semi-bold, dark slate (`#0F172A`).
- **Body**: Regular, slate (`#334155`).
- **Labels**: Small, uppercase, tracking-wide.

## 4. Status Language (The Human Translator)

| Technical State | Human Label | Color |
| :--- | :--- | :--- |
| `Running` | **Healthy** | Green |
| `Exited(0)` | **Stopped** | Grey |
| `Exited(1)` | **Crashed** | Red |
| `Restarting` | **Restarting...** | Yellow |
| `OOMKilled` | **Out of Memory** | Red |
| `Pulling` | **Updating...** | Blue |

## 5. Spacing & Radius
- **Border Radius**: `8px` (Standard), `4px` (Small inputs).
- **Padding**: `16px` (Standard Card), `24px` (Page Comfort).
