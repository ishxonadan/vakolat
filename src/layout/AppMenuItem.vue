<script setup>
import { useLayout } from '@/layout/composables/layout';
import { computed, onBeforeMount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const { layoutState, setActiveMenuItem, onMenuToggle } = useLayout();

const props = defineProps({
    item: {
        type: Object,
        default: () => ({})
    },
    index: {
        type: Number,
        default: 0
    },
    root: {
        type: Boolean,
        default: true
    },
    parentItemKey: {
        type: String,
        default: null
    }
});

const isActiveMenu = ref(false);
const itemKey = ref(null);

onBeforeMount(() => {
    itemKey.value = props.parentItemKey ? props.parentItemKey + '-' + props.index : String(props.index);

    const activeItem = layoutState.activeMenuItem;

    isActiveMenu.value = activeItem === itemKey.value || activeItem ? activeItem.startsWith(itemKey.value + '-') : false;
});

watch(
    () => layoutState.activeMenuItem,
    (newVal) => {
        isActiveMenu.value = newVal === itemKey.value || newVal.startsWith(itemKey.value + '-');
    }
);

function itemClick(event, item) {
    if (item.disabled) {
        event.preventDefault();
        return;
    }

    if ((item.to || item.url) && (layoutState.staticMenuMobileActive || layoutState.overlayMenuActive)) {
        onMenuToggle();
    }

    if (item.command) {
        item.command({ originalEvent: event, item: item });
    }

    const foundItemKey = item.items ? (isActiveMenu.value ? props.parentItemKey : itemKey) : itemKey.value;

    setActiveMenuItem(foundItemKey);
}

function checkActiveRoute(item) {
    return route.path === item.to;
}

function routeInItem(item) {
    if (!item) return false;
    const to = item.to;
    if (to && (route.path === to || route.path.startsWith(`${to}/`))) return true;
    return Array.isArray(item.items) && item.items.some(routeInItem);
}

const sectionHasActiveChild = computed(() => Boolean(props.item?.items) && routeInItem(props.item));

const SYMBOL_BY_LABEL = {
    'Xodimlar boshqaruvi': 'badge',
    Kategoriyalar: 'sell',
    Hujjatlar: 'article',
    'Akademik daraja': 'school',
    "To'liq matnga ruxsat": 'public'
};

const SYMBOL_BY_ICON = {
    'pi-home': 'home',
    'pi-user': 'group',
    'pi-users': 'groups',
    'pi-tags': 'confirmation_number',
    'pi-chart-bar': 'bar_chart',
    'pi-chart-line': 'trending_up',
    'pi-chart-pie': 'pie_chart',
    'pi-globe': 'language',
    'pi-bookmark': 'bookmark',
    'pi-building': 'domain',
    'pi-wallet': 'payments',
    'pi-send': 'send',
    'pi-credit-card': 'credit_card',
    'pi-briefcase': 'work',
    'pi-history': 'history',
    'pi-book': 'description',
    'pi-language': 'translate',
    'pi-list': 'list',
    'pi-id-card': 'id_card',
    'pi-key': 'key',
    'pi-sitemap': 'account_tree',
    'pi-sliders-h': 'tune',
    'pi-cog': 'settings',
    'pi-sign-out': 'logout'
};

const symbol = computed(() => {
    const item = props.item || {};
    if (item.symbol) return item.symbol;
    if (SYMBOL_BY_LABEL[item.label]) return SYMBOL_BY_LABEL[item.label];
    const iconClass = String(item.icon || '')
        .split(/\s+/)
        .find((c) => c.startsWith('pi-') && c !== 'pi-fw');
    return SYMBOL_BY_ICON[iconClass] || null;
});
</script>

<template>
    <li :class="{ 'layout-root-menuitem': root, 'active-menuitem': isActiveMenu }">
        <div v-if="root && item.visible !== false" class="layout-menuitem-root-text">{{ item.label }}</div>
        <a v-if="(!item.to || item.items) && item.visible !== false" :href="item.url" @click="itemClick($event, item, index)" :class="[item.class, { 'section-active': sectionHasActiveChild }]" :target="item.target" tabindex="0">
            <span v-if="symbol" class="material-symbols-outlined layout-menuitem-icon" aria-hidden="true">{{ symbol }}</span>
            <i v-else :class="item.icon" class="layout-menuitem-icon"></i>
            <span class="layout-menuitem-text">{{ item.label }}</span>
            <span v-if="item.items" class="material-symbols-outlined layout-submenu-toggler" aria-hidden="true">expand_more</span>
        </a>
        <router-link v-if="item.to && !item.items && item.visible !== false" @click="itemClick($event, item, index)" :class="[item.class, { 'active-route': checkActiveRoute(item) }]" tabindex="0" :to="item.to">
            <span v-if="symbol" class="material-symbols-outlined layout-menuitem-icon" aria-hidden="true">{{ symbol }}</span>
            <i v-else :class="item.icon" class="layout-menuitem-icon"></i>
            <span class="layout-menuitem-text">{{ item.label }}</span>
        </router-link>
        <Transition v-if="item.items && item.visible !== false" name="layout-submenu">
            <ul v-show="root ? true : isActiveMenu" class="layout-submenu">
                <app-menu-item v-for="(child, i) in item.items" :key="child" :index="i" :item="child" :parentItemKey="itemKey" :root="false"></app-menu-item>
            </ul>
        </Transition>
    </li>
</template>

<style lang="scss" scoped></style>
