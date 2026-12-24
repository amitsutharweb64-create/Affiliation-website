'use client';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '../ui/Toast';

export const MotionRoot = ({ children }) => <MotionConfig reducedMotion="user"><ToastProvider>{children}</ToastProvider></MotionConfig>;
