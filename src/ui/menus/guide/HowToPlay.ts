import { element, menuTitle } from '../../dom';
import { icon } from '../../icon';
import { isMobileView } from '../../viewport';
import { bindTabKeys } from '../tabs';
import { guideExamples } from './examples/GuideExamples';
import { general } from './general';
import { nomadGroups } from './nomad';
import { instructionFor, type GuideGroup, type GuideTopic } from './topics';

function tabStrip(name: string, labels: string[], panel: HTMLElement, change: (index: number) => void) {
    const list = element('div', 'guide-tabs');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', name);
    const tabs = labels.map((label, index) => {
        const tab = element('button', '', label);
        tab.id = panel.id + '-' + index;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', panel.id);
        tab.addEventListener('click', () => select(index));
        return tab;
    });
    function select(index: number) {
        tabs.forEach((tab, i) => {
            tab.tabIndex = i === index ? 0 : -1;
            tab.setAttribute('aria-selected', String(i === index));
        });
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tabs[index].id);
        change(index);
    }
    list.append(...tabs);
    bindTabKeys(list, tabs, select);
    return { list, select };
}

function topicButton(topic: GuideTopic, index: number) {
    const button = element('button', 'guide-topic');
    button.id = 'guide-topic-' + index;
    button.append(icon(topic.icon));
    if (topic.scope) {
        const label = topic.scope === 'classic' ? 'Classic Only' : 'Both Modes';
        const badge = element('span', 'guide-mode ' + topic.scope, label);
        badge.id = button.id + '-mode';
        button.setAttribute('aria-label', topic.title);
        button.setAttribute('aria-describedby', badge.id);
        const copy = element('span', 'guide-topic-copy', topic.title);
        copy.append(badge);
        button.append(copy);
    } else button.append(topic.title);
    return button;
}

function topicDetails(topic: GuideTopic, touch: boolean, inline: boolean) {
    const panel = element('article', 'guide-detail');
    panel.id = 'guide-detail';
    const heading = element('header');
    if (!inline) heading.append(icon(topic.icon), element('h2', '', topic.title));
    heading.append(element('p', '', topic.summary));
    const rows = element('dl');
    for (const [label, value] of topic.rows) {
        rows.append(element('dt', '', label), element('dd', '', instructionFor(value, touch)));
    }
    const tip = element('p', 'guide-tip', instructionFor(topic.tip, touch));
    tip.prepend(element('strong', '', 'Tip'));
    panel.append(heading, rows, tip);
    return panel;
}

export function createGuidePage(signal: AbortSignal) {
    const narrowPortrait = matchMedia('(orientation: portrait) and (max-width: 679px)');
    const section = element('section', 'guide');
    const examples = guideExamples(section, signal);
    const panel = element('div', 'guide-panel');
    const body = element('div', 'guide-body');
    const list = element('div', 'guide-list');
    panel.id = 'guide-panel';
    body.id = 'guide-body';
    body.append(list);

    const selections = new Map<GuideGroup, number>();
    let group = general;
    let category = 0;
    let touch = false;
    let inline = false;
    let buttons: HTMLButtonElement[] = [];
    let detail: HTMLElement | undefined;

    function selectTopic(index: number | undefined) {
        if (index === undefined) selections.delete(group);
        else selections.set(group, index);
        detail?.remove();
        buttons.forEach((button, i) => {
            button.setAttribute(inline ? 'aria-expanded' : 'aria-pressed', String(index === i));
            button.removeAttribute('aria-controls');
        });
        if (index === undefined) return;
        const active = buttons[index];
        detail = topicDetails(group.topics[index], touch, inline);
        examples.attach(group.topics[index], detail, touch);
        active.setAttribute('aria-controls', detail.id);
        detail.setAttribute('aria-labelledby', active.id);
        if (inline) {
            active.after(detail);
            // Keep the topic heading reachable even when its explanation needs scrolling.
            if (active.offsetTop < list.scrollTop || detail.offsetTop + detail.offsetHeight > list.scrollTop + list.clientHeight) {
                list.scrollTop = active.offsetTop - 2;
            }
        } else {
            detail.tabIndex = 0;
            body.append(detail);
            active.scrollIntoView({ block: 'nearest' });
        }
    }

    function showGroup(next: GuideGroup) {
        group = next;
        touch = isMobileView();
        inline = touch && narrowPortrait.matches;
        body.classList.toggle('accordion', inline);
        buttons = group.topics.map((topic, index) => {
            const button = topicButton(topic, index);
            button.addEventListener('click', () => {
                examples.close();
                selectTopic(inline && selections.get(group) === index ? undefined : index);
            });
            return button;
        });
        list.replaceChildren(...buttons);
        list.scrollTop = 0;
        // Show the full index on a phone until the player picks a topic.
        selectTopic(selections.get(group) ?? (inline ? undefined : 0));
    }

    const categories = tabStrip('Nomad topics', nomadGroups.map(item => item.label), body, index => {
        examples.close();
        category = index;
        showGroup(nomadGroups[index]);
    });
    categories.list.classList.add('guide-categories');
    const modes = tabStrip('How to Play', [general.label, 'Nomad'], panel, index => {
        examples.close();
        categories.list.hidden = index === 0;
        if (index === 1) categories.select(category);
        else {
            body.removeAttribute('role');
            body.removeAttribute('aria-labelledby');
            showGroup(general);
        }
    });
    panel.append(categories.list, body);
    section.append(menuTitle('How to', 'Play'), modes.list, panel);
    window.addEventListener('resize', () => {
        if (!section.isConnected) return;
        const mobile = isMobileView();
        const compact = mobile && narrowPortrait.matches;
        if (mobile !== touch) examples.close();
        if (mobile !== touch || inline !== compact) showGroup(group);
        else if (touch && !inline && group === general) {
            // Mode labels can wrap onto a second line as the list narrows.
            list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
        }
    }, { signal });
    function open() {
        selections.clear();
        category = 0;
        modes.select(0);
        return section;
    }
    return { open, closeExample: examples.close };
}
