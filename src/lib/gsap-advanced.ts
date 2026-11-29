"use client";

/**
 * The heavier interaction plugins are registered once when a component
 * actually needs them, rather than adding them to every page's first load.
 */
import { Draggable } from "gsap/Draggable";
import { Flip } from "gsap/Flip";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { gsap } from "./gsap";

gsap.registerPlugin(Draggable, Flip, InertiaPlugin);

export { Draggable, Flip, InertiaPlugin };
