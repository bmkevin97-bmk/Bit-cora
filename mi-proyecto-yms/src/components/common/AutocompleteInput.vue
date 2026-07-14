<template>
  <div class="autocomplete-wrapper" ref="wrapperRef">
    <div class="autocomplete-input-wrapper">
      <input
        ref="inputRef"
        type="text"
        class="autocomplete-input"
        :value="modelValue"
        @input="onInput"
        @focus="isOpen = true"
        @blur="onBlur"
        @keydown="onKeydown"
        :placeholder="placeholder"
        :readonly="readonly"
        :disabled="disabled"
        autocomplete="off"
      />
      <button
        v-if="modelValue && !readonly && !disabled"
        class="autocomplete-clear"
        type="button"
        @mousedown.prevent="clearValue"
        aria-label="Limpiar"
      >&times;</button>
    </div>
    <ul v-if="isOpen && filteredItems.length > 0" class="autocomplete-list">
      <li
        v-for="(item, index) in filteredItems"
        :key="getItemKey(item, index)"
        :class="['autocomplete-item', { highlighted: index === highlightedIndex }]"
        @mousedown.prevent="selectItem(item)"
        @mouseenter="highlightedIndex = index"
      >
        {{ getItemText(item) }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Item {
  [key: string]: unknown
}

const props = withDefaults(defineProps<{
  modelValue: string
  items: (Item | string)[]
  itemText?: string
  placeholder?: string
  readonly?: boolean
  disabled?: boolean
}>(), {
  itemText: '',
  placeholder: '',
  readonly: false,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const wrapperRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const highlightedIndex = ref(-1)

function getItemText(item: Item | string): string {
  if (typeof item === 'string') return item
  if (props.itemText) {
    const val = item[props.itemText]
    return val != null ? String(val) : ''
  }
  return String(item)
}

function getItemKey(item: Item | string, index: number): string {
  if (typeof item === 'string') return item + '-' + index
  if (props.itemText) {
    const val = item[props.itemText]
    return (val != null ? String(val) : 'item') + '-' + index
  }
  return 'item-' + index
}

const filteredItems = computed(() => {
  const search = props.modelValue.toLowerCase().trim()
  if (!search) return props.items
  return props.items.filter((item: Item | string) =>
    getItemText(item).toLowerCase().includes(search)
  )
})

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  emit('update:modelValue', target.value)
  highlightedIndex.value = -1
}

function onBlur() {
  setTimeout(() => {
    isOpen.value = false
    highlightedIndex.value = -1
  }, 150)
}

function selectItem(item: Item | string) {
  emit('update:modelValue', getItemText(item))
  isOpen.value = false
  highlightedIndex.value = -1
}

function clearValue() {
  emit('update:modelValue', '')
  isOpen.value = true
  highlightedIndex.value = -1
}

function onKeydown(e: KeyboardEvent) {
  if (!isOpen.value && e.key !== 'Escape') return
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      if (!isOpen.value) isOpen.value = true
      highlightedIndex.value = Math.min(highlightedIndex.value + 1, filteredItems.value.length - 1)
      break
    case 'ArrowUp':
      e.preventDefault()
      highlightedIndex.value = Math.max(highlightedIndex.value - 1, 0)
      break
    case 'Enter':
      e.preventDefault()
      if (highlightedIndex.value >= 0 && highlightedIndex.value < filteredItems.value.length) {
        selectItem(filteredItems.value[highlightedIndex.value])
      }
      break
    case 'Escape':
      isOpen.value = false
      highlightedIndex.value = -1
      break
  }
}

function handleClickOutside(e: MouseEvent) {
  if (wrapperRef.value && !wrapperRef.value.contains(e.target as Node)) {
    isOpen.value = false
    highlightedIndex.value = -1
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside)
})
</script>

<style scoped>
.autocomplete-wrapper {
  position: relative;
  width: 100%;
}

.autocomplete-input-wrapper {
  position: relative;
  width: 100%;
}

.autocomplete-input {
  width: 100%;
  padding: 16px;
  border: 2px solid #2c3e50;
  border-radius: 15px;
  font-size: 1.1rem;
  font-weight: 600;
  background: #ffffff;
  color: #333333;
  box-sizing: border-box;
  transition: all 0.3s ease;
  outline: none;
}

.autocomplete-input:focus {
  border-color: #2c3e50;
}

.autocomplete-input:disabled {
  background: #f0f0f0;
  cursor: not-allowed;
}

.autocomplete-clear {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  color: #999;
  font-size: 1.5rem;
  line-height: 1;
  padding: 4px 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.autocomplete-clear:hover {
  color: #333;
}

.autocomplete-list {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #ddd;
  border-radius: 0 0 12px 12px;
  max-height: 220px;
  overflow-y: auto;
  z-index: 1000;
  list-style: none;
  margin: 0;
  padding: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.autocomplete-item {
  padding: 10px 14px;
  cursor: pointer;
  font-size: 1rem;
  color: #333;
  transition: background-color 0.15s;
}

.autocomplete-item:hover,
.autocomplete-item.highlighted {
  background-color: #e3f2fd;
}
</style>
