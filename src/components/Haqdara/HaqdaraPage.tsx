import { useEffect, useLayoutEffect } from 'react';
import './haqdara-fonts.css';
import '../../../Haqdara_Website/src/styles/base.css';
import '../../../Haqdara_Website/src/styles/film.css';
import '../../../Haqdara_Website/src/styles/gift.css';
import '../../../Haqdara_Website/src/styles/letter.css';
import '../../../Haqdara_Website/src/styles/haqnama.css';
import '../../../Haqdara_Website/src/styles/quiz.css';
import '../../../Haqdara_Website/src/styles/finale.css';
import HaqdaraApp from '../../../Haqdara_Website/src/App.jsx';
import { player } from '../../../Haqdara_Website/src/lib/player.js';

const HAQDARA_TITLE = 'Haqdara by Yogiraj Pore';

interface HaqdaraPageProps {
    pauseAudio?: boolean;
}

/**
 * Mounts the embedded Haqdara microsite and cleans up document classes,
 * floating petal nodes, Web Audio playback, and title on unmount.
 */
const HaqdaraPage = ({ pauseAudio = false }: HaqdaraPageProps) => {
    useLayoutEffect(() => {
        const html = document.documentElement;
        const body = document.body;
        const previousTitle = document.title;

        html.classList.add('haqdara-active', 'js');
        body.classList.add('haqdara-active');
        document.title = HAQDARA_TITLE;

        return () => {
            player.stop();
            html.classList.remove('haqdara-active', 'js', 'gl', 'past', 'start');
            body.classList.remove('haqdara-active');
            document.querySelectorAll('body > i.bit').forEach((node) => node.remove());
            document.title = previousTitle;
        };
    }, []);

    useEffect(() => {
        if (pauseAudio) {
            player.stop();
        }
    }, [pauseAudio]);

    return (
        <div className="haqdara-root haqdara-embedded">
            <HaqdaraApp />
        </div>
    );
};

export default HaqdaraPage;
