<script setup>
import { ref } from 'vue';

const name = ref('Ada');
</script>

<template>
  <ui-field label="Name">
    <ui-input :value.prop="name" @change="name = $event.target.value" />
  </ui-field>
  <ui-button variant="primary" @click="name = 'Ada'">Reset</ui-button>
  <output>Hello, {{ name }}</output>
</template>
