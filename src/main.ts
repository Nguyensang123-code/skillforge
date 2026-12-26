import './styles/studio.css';
import { mountSkillForgeApp } from './ui/app';

const appRoot = document.getElementById('app');
if (appRoot) {
  mountSkillForgeApp(appRoot);
}
