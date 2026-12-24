'use client';
import { useEffect } from 'react';
import { motion } from 'framer-motion';

let visited = false;

/** Fades between pages. The first page appears at once, so the animation never slows the initial load. */
export default function Template({ children }) {
  useEffect(() => { visited = true; }, []);
  return <motion.div initial={visited ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.28 }}>{children}</motion.div>;
}
