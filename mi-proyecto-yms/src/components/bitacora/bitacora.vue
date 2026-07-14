<template>
  <div class="main-container">
    <!-- = MENU = -->
    <div v-if="vistaActual === 'menu'" class="menu-wrapper">
      <div class="welcome">
        <h3>Bienvenido al sistema de Control Vehicular</h3>
        <h4>Elija una opción para comenzar</h4>
      </div>
      <main class="content">
        <div
          class="card entrada"
          @click="irAEntrada" 
          :class="{ seleccionada: seleccion === 'ENTRADA' }"
        >
          ENTRADA
        </div>

        <div class="divider"></div>

        <div
          class="card salida"
          @click="irASalida"
          :class="{ seleccionada: seleccion === 'SALIDA' }"
        >
          SALIDA
        </div>
      </main>

      <div class="acciones">
        <button class="btn-secundario btn-bitacora" @click="$router.push('/bitacora')">
          Bitácora
        </button>
        <button class="btn-secundario btn-reporte" @click="irAReporte">
          Reporte
        </button>
      </div>

     </div>
        
    <!-- OPCIONES ENTRADA -->
   <div v-else-if="vistaActual === 'entrada_opcion'" class="entrada-wrapper">
      <header class="header-bitacora">
        <button class="btn-back" @click="volverAlMenu" aria-label="Volver">
          <span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        </button>
        <h2>Entrada</h2>
      </header>

    <div class="entrada-opciones">
      <div class="opciones-grid">
      <!-- VIAJE -->
        <div class="opcion-card viaje" @click="irAViaje">
          <div class="icono">
            <span class="material-symbols-outlined" aria-hidden="true">description</span>
          </div>
          <p>VIAJE</p>
        </div>

       <!-- MOVEDOR -->
        <div
          class="opcion-card movedor"
          @click="irAMovedor"
        >
          <div class="icono">
            <span class="material-symbols-outlined" aria-hidden="true">local_shipping</span>
          </div>
          <p>MOVEDOR</p>
        </div>
      </div>
    </div>

</div>
         <!-- FORMULARIO DE SALIDA (VISTA ACTUALIZADA) -->
     <div v-else-if="vistaActual === 'formulario_salida'">
       <header class="header-bitacora">
        <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
        <h2>Salida</h2>
      </header>

      <main class="form-container show-sin-r1-red">
        <!-- Paso 1: ID Empleado -->
        <div class="input-section">
          <div class="input-group">
            <div class="floating-label-wrapper">
              <input
                v-model="empleadoId"
                type="text"
                inputmode="numeric"
                placeholder=" "
                class="custom-input"
                @keydown.enter.prevent="buscarEmpleado"
              />
              <label>ID Empleado</label>
            </div>
            <button
              type="button"
              class="btn-buscar-form"
              :disabled="buscandoEmpleado"
              @click.prevent.stop="buscarEmpleado"
            >
              BUSCAR
            </button>
          </div>
        </div>

        <!-- Campos Secuenciales -->
        <transition name="fade">
          <div v-if="mostrarCamposSalida" class="campos-dinamicos">
            <!-- Nombre -->
            <div class="campo-info">
              <label>Nombre:</label>
              <input
                :value="datosEmpleado?.nombre"
                readonly
                class="input-readonly"
              />
            </div>

            <!-- Unidad -->
            <div class="campo-info">
              <label>NO. UNIDAD:</label>
              <AutocompleteInput
                v-model="unidadSeleccionada"
                :items="unidadesCatalogo"
                item-text="NoUnidad"
                placeholder="Escribe o selecciona una unidad"
              />
              <div v-if="placasUnidad" class="campo-info" style="margin-top: 8px;">
                <input
                  :value="placasUnidad"
                  readonly
                  class="input-readonly"
                  style="text-align: center; font-weight: bold;"
                />
              </div>
            </div>

            <!-- Paso Placas -->
            <div class="placas-section">
              <p class="label-placas">PLACAS:</p>
              <div class="toggle-group">
                <button
                  type="button"
                  :class="{ activo: placasSeleccionadas.includes('Delantera') }"
                  @click="togglePlaca('Delantera')"
                >
                  Delantera
                </button>
                <button
                  type="button"
                  :class="{ activo: placasSeleccionadas.includes('Trasera') }"
                  @click="togglePlaca('Trasera')"
                >
                  Trasera
                </button>
              </div>
            </div>

            <!-- FILTRO R1 (CON R1 / SIN R1) -->
    <div v-if="mostrarCamposSalida" class="r1-filter-group">
              <button
                type="button"
                class="btn-r1"
                :class="{ activo: tieneR1 }"
                @click="setR1(true)"
              >
                CON R1
              </button>
              <button
                v-if="tieneR1"
                type="button"
                class="btn-r1 btn-sin-r1"
                @click="setR1(false)"
              >
                SIN R1
              </button>
            </div>

            <!-- SECCIÓN DETALLE R1 -->
            <transition name="fade">
              <div v-if="tieneR1" class="r1-details-section">
                <h3 class="section-title">
                  Información del Remolque #1
                </h3>

                <div class="grid-inputs">
                  <div class="campo-info">
                    <label>No. R1</label>
                    <AutocompleteInput
                      v-model="idR1"
                      :items="remolquesCatalogo"
                      item-text="NoRemolque"
                      placeholder="No. R1"
                    />
                  </div>

                  <div class="campo-info">
                    <label>Placas R1:</label>
                    <input
                      v-model="placasR1"
                      type="text"
                      class="custom-input-small"
                      placeholder="Placas R1"
                    />
                  </div>
                </div>

                <!-- Botones SI / NO -->
                <div class="r1-switches">
                  <div class="switch-item">
                    <p>Placas R1</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1TienePlacas === true }"
                        @click="toggleR1Placas(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1TienePlacas === false }"
                        @click="toggleR1Placas(false)"
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div class="switch-item">
                    <p>Cargado R1</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1Cargado === true }"
                        @click="toggleR1Cargado(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1Cargado === false }"
                        @click="toggleR1Cargado(false)"
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div class="switch-item">
                    <p>Thermo R1 Encendido</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1ThermoEncendido === true }"
                        @click="toggleR1Thermo(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1ThermoEncendido === false }"
                        @click="toggleR1Thermo(false)"
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>

                <!-- NIVEL DE COMBUSTIBLE -->
                <div class="combustible-container">
                  <p class="section-title">Nivel de Combustible R1</p>

                  <div class="gauge-wrapper">
                    <svg viewBox="0 0 100 50" class="gauge">
                      <!-- Fondo -->
                      <path
                        d="M 10 45 A 40 40 0 0 1 90 45"
                        fill="none"
                        stroke="#e0e0e0"
                        stroke-width="8"
                        stroke-linecap="round"
                      />
                      <!-- Progreso -->
                      <path
                        d="M 10 45 A 40 40 0 0 1 90 45"
                        fill="none"
                        :stroke="colorCombustible"
                        stroke-width="8"
                        stroke-linecap="round"
                        :stroke-dasharray="(nivelCombustible * 126) / 100 + ' 126'"
                      />
                      <!-- Texto -->
                      <text
                        x="50"
                        y="40"
                        text-anchor="middle"
                        class="gauge-text"
                      >
                        {{ nivelCombustible }}%
                      </text>
                    </svg>
                  </div>

                  <!-- Slider -->
                  <div class="slider-wrapper">
                    <input
                      type="range"
                      v-model.number="nivelCombustible"
                      min="0"
                      max="100"
                      class="custom-slider"
                    />
                    <p class="fuel-label">
                      Nivel de Combustible R1:
                      <strong>{{ nivelCombustible }}</strong>
                    </p>
                  </div>
                </div>

                <div class="campo-info mt-2">
                  <input
                    v-model="r1Temperatura"
                    type="text"
                    class="custom-input"
                    placeholder="Temperatura"
                  />
                </div>
              </div>
            
            </transition>
            
            <!-- FILTRO R2 (CON R2) -->
              <div v-if="tieneR1" class="r1-filter-group">
              <button
              type="button"
              class="btn-r1"
              :class="{ activo: tieneR2 }"
              @click="tieneR2 = !tieneR2"
              >
             CON R2
             </button>
             <button
             type="button"
             class="btn-r1 btn-sin-r1"
             :class="{ activo_negativo: !tieneR2 }"
             @click="tieneR2 = false"
            >
             SIN R2
              </button>
            </div>

          <!-- SECCIÓN DETALLE R2 -->
         <transition name="fade">
         <div v-if="tieneR2" class="r1-details-section">
         <h3 class="section-title">Información del Remolque #2</h3>

         <div class="grid-inputs">
              <div class="campo-info">
               <label>No. Dolly</label>
              <AutocompleteInput
                v-model="idDolly"
                :items="dollyCatalogo"
                item-text="NoDolly"
                placeholder="No. Dolly"
              />
         </div>

         <div class="campo-info">
           <label>Placas del Dolly</label>
          <input
            v-model="placasDolly"
            type="text"
            class="custom-input-small"
            placeholder="Placas Dolly"
          />
        </div>

        <div class="campo-info">
          <label>No. R2</label>
          <AutocompleteInput
            v-model="idR2"
            :items="remolquesCatalogo"
            item-text="NoRemolque"
            placeholder="No. R2"
          />
        </div>

        <div class="campo-info">
          <label>Placas R2</label>
          <input
            v-model="placasR2"
            type="text"
            class="custom-input-small"
            placeholder="Placas R2"
          />
        </div>
      </div>

     <!-- Switches R2 -->
    <div class="r1-switches">
      <div class="switch-item">
        <p>Cargado R2</p>
        <div class="mini-toggle">
          <button
            :class="{ activo: r2Cargado === true }"
            @click="r2Cargado = true"
          >
            Si
          </button>
          <button
            :class="{ activo: r2Cargado === false }"
            @click="r2Cargado = false"
          >
            No
          </button>
        </div>
      </div>

      <div class="switch-item">
        <p>Thermo R2 Encendido</p>
        <div class="mini-toggle">
          <button
            :class="{ activo: r2ThermoEncendido === true }"
            @click="r2ThermoEncendido = true"
          >
            Si
          </button>
          <button
            :class="{ activo: r2ThermoEncendido === false }"
            @click="r2ThermoEncendido = false"
          >
            No
          </button>
        </div>
      </div>
    </div>

    <!-- NIVEL DE COMBUSTIBLE R2 -->
    <div class="combustible-container">
      <p class="section-title">Nivel de Combustible R2</p>

      <div class="gauge-wrapper">
        <svg viewBox="0 0 100 50" class="gauge">
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            stroke="#e0e0e0"
            stroke-width="8"
            stroke-linecap="round"
          />
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            :stroke="colorCombustibleR2"
            stroke-width="8"
            stroke-linecap="round"
            :stroke-dasharray="(nivelCombustibleR2 * 126) / 100 + ' 126'"
          />
          <text
            x="50"
            y="40"
            text-anchor="middle"
            class="gauge-text"
          >
            {{ nivelCombustibleR2 }}%
          </text>
        </svg>
      </div>

      <div class="slider-wrapper">
        <input
          type="range"
          v-model.number="nivelCombustibleR2"
          min="0"
          max="100"
          class="custom-slider"
        />
        <p class="fuel-label">
          Nivel de Combustible R2:
          <strong>{{ nivelCombustibleR2 }}</strong>
        </p>
      </div>
    </div>

    <div class="campo-info mt-2">
      <input
                 v-model="r2Temperatura"
                 type="text"
                 class="custom-input"
                 placeholder="Temperatura R2"
                 />
             </div>
            </div>
           </transition>

            <!-- Guardar -->
            <div class="acciones-form">
              <button
                type="button"
                class="btn-guardar-form"
                :disabled="!unidadSeleccionada || placasSeleccionadas.length === 0"
                @click="guardarSalida"
              >
                GUARDAR
              </button>
            </div>
          </div>
        </transition>
      </main>
    </div> 
    
    
    <!-- = ENTRADA MOVEDOR = -->
 
  <div v-else-if="vistaActual === 'entrada_movedor'">

  <header class="header-bitacora">
    <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
    <h2>Entrada · Movedor</h2>
  </header>

  <main class="form-container show-sin-r1-red">
    
   <!-- Paso 1: ID Empleado -->
   <div class="input-section">
     <div class="input-group">
       <div class="floating-label-wrapper">
         <input
          v-model="empleadoId"
          type="text"
          inputmode="numeric"
          placeholder=" "
          class="custom-input"
          @keydown.enter.prevent="buscarEmpleado"
        />
        <label>ID Empleado</label>
       </div>
       <button
         type="button"
         class="btn-buscar-form"
         :disabled="buscandoEmpleado"
         @click.prevent.stop="buscarEmpleado"
       >
         BUSCAR
         </button>
       </div>
     </div>

      <!-- Nombre del empleado -->
 <div v-if="mostrarCamposSalida" class="campo-info">
  <label>Nombre:</label>
  <input
    :value="datosEmpleado?.nombre"
    readonly
    class="input-readonly"
  />
</div>

            <!-- Unidad -->
            <div v-if="mostrarCamposSalida" class="campo-info">
              <label>NO. UNIDAD:</label>
              <AutocompleteInput
                v-model="unidadSeleccionada"
                :items="unidadesCatalogo"
                item-text="NoUnidad"
                placeholder="Escribe o selecciona una unidad"
              />
              <div v-if="placasUnidad" class="campo-info" style="margin-top: 8px;">
                <input
                  :value="placasUnidad"
                  readonly
                  class="input-readonly"
                  style="text-align: center; font-weight: bold;"
                />
              </div>
            </div>

            <!-- Placas -->
            <div v-if="mostrarCamposSalida" class="placas-section">
              <p class="label-placas">PLACAS:</p>
              <div class="toggle-group">
                <button
                  type="button"
                  :class="{ activo: placasSeleccionadas.includes('Delantera') }"
                  @click="togglePlaca('Delantera')"
                >
                  Delantera
                </button>
                <button
                  type="button"
                  :class="{ activo: placasSeleccionadas.includes('Trasera') }"
                  @click="togglePlaca('Trasera')"
                >
                  Trasera
                </button>
              </div>
            </div>

    <div v-if="mostrarCamposSalida" class="r1-filter-group">
              <button
                type="button"
                class="btn-r1"
                :class="{ activo: tieneR1 }"
                @click="setR1(true)"
              >
                CON R1
              </button>
              <button
                v-if="tieneR1"
                type="button"
                class="btn-r1 btn-sin-r1"
                @click="setR1(false)"
              >
                SIN R1
              </button>
            </div>

            <!-- SECCIÓN DETALLE R1 -->
            <transition name="fade">
              <div v-if="tieneR1" class="r1-details-section">
                <h3 class="section-title">
                  Información del Remolque #1
                </h3>

                <div class="grid-inputs">
                   <div class="campo-info">
                     <label>No. R1</label>
                     <AutocompleteInput
                        v-model="idR1"
                        :items="remolquesCatalogo"
                        item-text="NoRemolque"
                        placeholder="No. R1"
                      />
                   </div>

                  <div class="campo-info">
                    <label>Placas R1:</label>
                    <input
                      v-model="placasR1"
                      type="text"
                      class="custom-input-small"
                      placeholder="Placas R1"
                    />
                  </div>
                </div>

                <!-- Botones SI / NO -->
                <div class="r1-switches">
                  <div class="switch-item">
                    <p>Placas R1</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1TienePlacas === true }"
                        @click="toggleR1Placas(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1TienePlacas === false }"
                        @click="toggleR1Placas(false)"
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div class="switch-item">
                    <p>Cargado R1</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1Cargado === true }"
                        @click="toggleR1Cargado(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1Cargado === false }"
                        @click="toggleR1Cargado(false)"
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div class="switch-item">
                    <p>Thermo R1 Encendido</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r1ThermoEncendido === true }"
                        @click="toggleR1Thermo(true)"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r1ThermoEncendido === false }"
                        @click="toggleR1Thermo(false)"
                      >
                        No
                      </button>
                    </div>
                    </div>
                </div>

                <div class="campo-info mt-2">
                  <input
                    v-model="r1Temperatura"
                    type="text"
                    class="custom-input"
                    placeholder="Temperatura"
                  />
                </div>
              </div>
            
            </transition>

            <!-- FILTRO R2 (CON R2) -->
            <div v-if="tieneR1" class="r1-filter-group">
              <button
                type="button"
                class="btn-r1"
                :class="{ activo: tieneR2 }"
                @click="tieneR2 = !tieneR2"
              >
                CON R2
              </button>
              <button
                type="button"
                class="btn-r1 btn-sin-r1"
                :class="{ activo_negativo: !tieneR2 }"
                @click="tieneR2 = false"
              >
                SIN R2
              </button>
            </div>

            <!-- SECCIÓN DETALLE R2 -->
            <transition name="fade">
              <div v-if="tieneR2" class="r1-details-section">
                <h3 class="section-title">Información del Remolque #2</h3>

                <div class="grid-inputs">
                   <div class="campo-info">
                     <label>No. Dolly</label>
                     <AutocompleteInput
                        v-model="idDolly"
                        :items="dollyCatalogo"
                        item-text="NoDolly"
                        placeholder="No. Dolly"
                      />
                   </div>

                  <div class="campo-info">
                    <label>Placas del Dolly</label>
                    <input
                      v-model="placasDolly"
                      type="text"
                      class="custom-input-small"
                      placeholder="Placas Dolly"
                    />
                  </div>

                   <div class="campo-info">
                     <label>No. R2</label>
                     <AutocompleteInput
                        v-model="idR2"
                        :items="remolquesCatalogo"
                        item-text="NoRemolque"
                        placeholder="No. R2"
                      />
                   </div>

                  <div class="campo-info">
                    <label>Placas R2</label>
                    <input
                      v-model="placasR2"
                      type="text"
                      class="custom-input-small"
                      placeholder="Placas R2"
                    />
                  </div>
                </div>

                <!-- Switches R2 -->
                <div class="r1-switches">
                  <div class="switch-item">
                    <p>Cargado R2</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r2Cargado === true }"
                        @click="r2Cargado = true"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r2Cargado === false }"
                        @click="r2Cargado = false"
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div class="switch-item">
                    <p>Thermo R2 Encendido</p>
                    <div class="mini-toggle">
                      <button
                        :class="{ activo: r2ThermoEncendido === true }"
                        @click="r2ThermoEncendido = true"
                      >
                        Si
                      </button>
                      <button
                        :class="{ activo: r2ThermoEncendido === false }"
                        @click="r2ThermoEncendido = false"
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>

                <div class="campo-info mt-2">
                  <input
                    v-model="r2Temperatura"
                    type="text"
                    class="custom-input"
                    placeholder="Temperatura R2"
                  />
                </div>
              </div>
            </transition>

            <div class="acciones-form">
            <button type="button" class="btn-guardar-form">
             GUARDAR ENTlRADA
            </button>
            </div>

  </main>
</div>
 
  
<!-- = ENTRADA VIAJE = -->
<div v-else-if="vistaActual === 'entrada_viaje'">
  <header class="header-bitacora">
    <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
    <h2>Entrada · Viaje</h2>
  </header>

  <main class="form-container">
    <!-- Paso 1: No. de Viaje -->
    <div class="input-section">
      <div class="input-group">
        <div class="floating-label-wrapper">
          <input
            v-model="numeroViaje"
            type="text"
            placeholder=" "
            class="custom-input"
            :disabled="buscandoViaje"
            @keydown.enter.prevent="buscarViaje"
          />
          <label>No. Viaje</label>
        </div>
        <button
          type="button"
          class="btn-buscar-form"
          :disabled="buscandoEmpleado || buscandoViaje"
          @click.prevent.stop="buscarViaje"
        >
          BUSCAR
        </button>
      </div>
    </div>

    <!-- Campos Secuenciales -->
    <transition name="fade">
      <div v-if="mostrarCamposSalida" class="campos-dinamicos">
        <!-- Caseta -->
        <div class="campo-info">
          <label>Caseta</label>
          <input :value="datosEmpleado?.caseta" readonly class="input-readonly" />
        </div>

        <!-- Nombre (ancho completo) -->
        <div class="campo-info">
          <label>Nombre</label>
          <input :value="datosEmpleado?.nombre" readonly class="input-readonly" />
        </div>

        <!-- No. Empleado / No. Económico / Placas -->
        <div class="grid-inputs grid-tres-campos">
          <div class="campo-info">
            <label>No. Empleado</label>
            <input :value="empleadoId" readonly class="input-readonly" />
          </div>
          <div class="campo-info">
            <label>No. Económico</label>
            <input :value="unidadSeleccionada" readonly class="input-readonly" />
          </div>
          <div class="placas-section">
            <p class="label-placas">PLACAS:</p>
            <div class="toggle-group">
              <button
                type="button"
                :class="{ activo: placasSeleccionadas.includes('Delantera') }"
                :disabled="buscandoViaje"
                @click="togglePlaca('Delantera')"
              >
                Delantera
              </button>
              <button
                type="button"
                :class="{ activo: placasSeleccionadas.includes('Trasera') }"
                :disabled="buscandoViaje"
                @click="togglePlaca('Trasera')"
              >
                Trasera
              </button>
            </div>
          </div>
        </div>

        <!-- SECCIÓN DETALLE R1 -->
          <div class="r1-details-section">
            <h3 class="section-title">Información del Remolque #1</h3>

            <div class="grid-inputs">
              <div class="campo-info">
                <label>No. R1</label>
                <input v-model="idR1" type="text" class="custom-input-small input-readonly" readonly />
              </div>
              <div class="campo-info">
                <label>Placas R1:</label>
                <input v-model="placasR1" type="text" class="custom-input-small input-readonly" readonly />
              </div>
            </div>

            <div class="r1-switches">
              <div class="switch-item">
                <p>Placas R1</p>
                <div class="mini-toggle">
                  <button :class="{ activo: r1TienePlacas === true }" :disabled="buscandoViaje" @click="toggleR1Placas(true)">Si</button>
                  <button :class="{ activo: r1TienePlacas === false }" :disabled="buscandoViaje" @click="toggleR1Placas(false)">No</button>
                </div>
              </div>
              <div class="switch-item">
                <p>Cargado R1</p>
                <div class="mini-toggle">
                  <button :class="{ activo: r1Cargado === true }" :disabled="buscandoViaje" @click="toggleR1Cargado(true)">Si</button>
                  <button :class="{ activo: r1Cargado === false }" :disabled="buscandoViaje" @click="toggleR1Cargado(false)">No</button>
                </div>
              </div>
              <div class="switch-item">
                <p>Thermo R1 Encendido</p>
                <div class="mini-toggle">
                  <button :class="{ activo: r1ThermoEncendido === true }" :disabled="buscandoViaje" @click="toggleR1Thermo(true)">Si</button>
                  <button :class="{ activo: r1ThermoEncendido === false }" :disabled="buscandoViaje" @click="toggleR1Thermo(false)">No</button>
                </div>
              </div>
            </div>

            <div class="campo-info mt-2">
              <input v-model="r1Temperatura" type="text" class="custom-input" placeholder="Temperatura" :disabled="buscandoViaje" />
            </div>
          </div>

        <!-- CON R2 -->
        <div v-if="tieneR1" class="r1-filter-group">
          <button type="button" class="btn-r1" :class="{ activo: tieneR2 }" :disabled="buscandoViaje" @click="tieneR2 = !tieneR2">CON R2</button>
          <button type="button" class="btn-r1 btn-sin-r1" :class="{ activo_negativo: !tieneR2 }" :disabled="buscandoViaje" @click="tieneR2 = false">SIN R2</button>
        </div>

        <!-- SECCIÓN DETALLE R2 -->
        <transition name="fade">
          <div v-if="tieneR2" class="r1-details-section">
            <h3 class="section-title">Información del Remolque #2</h3>

            <div class="grid-inputs">
              <div class="campo-info">
                <label>No. Dolly</label>
                <AutocompleteInput v-model="idDolly" :items="dollyCatalogo" item-text="NoDolly" placeholder="No. Dolly" :readonly="viajeCargado" :disabled="buscandoViaje" />
              </div>
              <div class="campo-info">
                <label>Placas del Dolly</label>
                <input v-model="placasDolly" type="text" class="custom-input-small" placeholder="Placas Dolly" :readonly="viajeCargado" :disabled="buscandoViaje" />
              </div>
              <div class="campo-info">
                <label>No. R2</label>
                <AutocompleteInput v-model="idR2" :items="remolquesCatalogo" item-text="NoRemolque" placeholder="No. R2" :readonly="viajeCargado" :disabled="buscandoViaje" />
              </div>
              <div class="campo-info">
                <label>Placas R2</label>
                <input v-model="placasR2" type="text" class="custom-input-small" placeholder="Placas R2" :readonly="viajeCargado" :disabled="buscandoViaje" />
              </div>
            </div>

            <div class="r1-switches">
              <div class="switch-item">
                <p>Cargado R2</p>
                <div class="mini-toggle">
                  <button :class="{ activo: r2Cargado === true }" :disabled="buscandoViaje" @click="r2Cargado = true">Si</button>
                  <button :class="{ activo: r2Cargado === false }" :disabled="buscandoViaje" @click="r2Cargado = false">No</button>
                </div>
              </div>
              <div class="switch-item">
                <p>Thermo R2 Encendido</p>
                <div class="mini-toggle">
                  <button :class="{ activo: r2ThermoEncendido === true }" :disabled="buscandoViaje" @click="r2ThermoEncendido = true">Si</button>
                  <button :class="{ activo: r2ThermoEncendido === false }" :disabled="buscandoViaje" @click="r2ThermoEncendido = false">No</button>
                </div>
              </div>
            </div>

            <div class="campo-info mt-2">
              <input v-model="r2Temperatura" type="text" class="custom-input" placeholder="Temperatura R2" :disabled="buscandoViaje" />
            </div>
          </div>
        </transition>

        <!-- Guardar -->
        <div class="acciones-form">
          <button type="button" class="btn-guardar-form" :disabled="guardandoMovimiento || buscandoViaje" @click="guardarViaje">GUARDAR</button>
        </div>
      </div>
    </transition>
  </main>
</div>

<!-- = REPORTE INICIAL = -->
<div v-else-if="vistaActual === 'reporte'" class="reporte-container">
    <header class="header-bitacora">
      <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
      <h2>Reporte</h2>
    </header>
    <main class="reporte-content">
      <div class="reporte-header-card">
        <div class="reporte-filtros">
          <span class="tag-caseta">Caseta</span>
          <button
            class="btn-cargar"
            @click="cargarReporte"
            :disabled="cargandoReporte"
          >
            {{ cargandoReporte ? 'CARGANDO...' : 'CARGAR REGISTROS' }}
          </button>
        </div>
      </div>
      <div v-if="errorReporte" class="reporte-error">{{ errorReporte }}</div>
    </main>
</div>

<!-- = REPORTE DETALLE = -->
<div v-else-if="vistaActual === 'reporte_detalle'" class="reporte-container">
    <header class="header-bitacora">
      <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
      <h2>Reporte</h2>
    </header>
    <main class="reporte-content">
      <div class="reporte-header-card">
        <div class="reporte-filtros">
          <span class="tag-caseta">Caseta</span>
          <button
            class="btn-cargar"
            @click="actualizarRegistros"
            :disabled="cargandoReporte"
          >
            {{ cargandoReporte ? 'ACTUALIZANDO...' : 'ACTUALIZAR REGISTROS' }}
          </button>
        </div>

        <div v-if="diasDisponibles.length" class="seleccionar-dia">
          <h3>Seleccionar día</h3>
          <select v-model="diaSeleccionado" @change="actualizarRangos(diaSeleccionado)">
            <option v-for="dia in diasDisponibles" :key="dia" :value="dia">
              {{ dia }}
            </option>
          </select>
          <p class="resumen">
            {{ totalRegistros }} registros ·
            {{ diasDisponibles.length }} días disponibles
          </p>
        </div>

        <div v-if="errorReporte" class="reporte-error">{{ errorReporte }}</div>

        <div v-if="descargandoReporte" class="descargando-indicator">
          <span class="spinner"></span>
          <span>Generando descarga...</span>
        </div>

        <div v-if="rangosReporte.length" class="rangos-grid">
          <div
            v-for="r in rangosReporte"
            :key="r.hora"
            :class="['rango-card', r.habilitado ? 'disponible' : 'no-disponible']"
          >
            <button
              class="btn-descargar"
              :disabled="!r.habilitado || descargandoReporte"
              @click="descargarReporteRango(diaSeleccionado, r.hora)"
              aria-label="Descargar reporte"
            >
              <svg class="icon-download" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </button>
            <strong>
              <span class="hora-inicio">{{ r.hora.split(' - ')[0] }}</span>
              <span class="material-symbols-outlined rango-flecha" aria-hidden="true">arrow_forward</span>
              <span class="hora-fin">{{ r.hora.split(' - ')[1] }}</span>
            </strong>
            <span class="rango-count">{{ r.cantidad }} reg.</span>
            <span>
              <span class="material-symbols-outlined estado-icon" aria-hidden="true">{{ r.habilitado ? 'check_circle' : 'schedule' }}</span>
              {{ r.habilitado ? 'Disponible' : 'Pendiente' }}
            </span>
          </div>
        </div>
      </div>
    </main>
</div>


    <!-- BITACORA -->
    <div v-else>
      <header class="header-bitacora">
        <button class="btn-back" @click="volverAlMenu" aria-label="Volver"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
        <h2>YMS</h2>
      </header>

      <nav class="filtros-casetas">
        <button
          @click="cambiarFiltro('Activo')"
          :class="{ activo: filtroSeleccionado === 'Activo' }"
        >
          TODOS
        </button>
        <button
          v-for="n in 3"
          :key="n"
          @click="cambiarFiltro('Caseta' + n)"
          :class="{ activo: filtroSeleccionado === 'Caseta' + n }"
        >
          CASETA {{ n }}
        </button>
      </nav>

      <div class="resumen-paginacion">
        Mostrando
        {{ (paginaActual - 1) * 20 + 1 }}
        a
        {{ Math.min(paginaActual * 20, registrosFiltrados.length) }}
        de
        {{ registrosFiltrados.length }}
        registros
      </div>

      <main class="lista-registros">
        <div class="tabla-registros">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Tipo</th>
                <th>Nombre</th>
                <th>Unidad</th>
                <th>Caseta</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="reg in registrosPaginados"
                :key="reg.id + '-' + reg.tiempo"
              >
                <td>#{{ reg.id }}</td>
                <td>
                  <span
                    class="tag"
                    :class="reg.TipoMov.toLowerCase()"
                  >
                    {{ reg.TipoMov }}
                  </span>
                </td>
                <td>{{ reg.nombre }}</td>
                <td>{{ reg.id_unidad }}</td>
                <td>{{ reg.username }}</td>
                <td>{{ reg.tiempo }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="cards-registros">
          <div
            v-for="reg in registrosPaginados"
            :key="reg.id + '-' + reg.tiempo"
            class="tarjeta-registro"
          >
            <div class="reg-top">
              <span>#{{ reg.id }}</span>
              <span
                class="tag"
                :class="reg.TipoMov.toLowerCase()"
              >
                {{ reg.TipoMov }}
              </span>
            </div>

            <p class="nombre">{{ reg.nombre }}</p>

            <div class="reg-bottom">
              <span><b>Unidad:</b> {{ reg.id_unidad }}</span>
              <span><b>Caseta:</b> {{ reg.username }}</span>
              <span><b>Fecha:</b> {{ reg.tiempo }}</span>
            </div>
          </div>
        </div>

        <div class="paginacion">
          <button
            @click="paginaActual--"
            :disabled="paginaActual === 1"
          >
            <span class="material-symbols-outlined" aria-hidden="true">chevron_left</span> Anterior
          </button>
          <span>
            Página {{ paginaActual }} de {{ totalPaginas }}
          </span>
          <button
            @click="paginaActual++"
            :disabled="paginaActual === totalPaginas"
          >
            Siguiente <span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
          </button>
        </div>
      </main>
    </div>
  
    <!-- OVERLAY CARGA -->
    <div v-if="cargando || cargandoReporte" class="loading-overlay">
      <div class="loading-box">
        <span class="spinner"></span>
        <p>
        {{ cargandoReporte
        ? 'Cargando registros...'
        : 'Generando tabla, por favor espere…'
        }}
        </p>
      </div>
    </div>
  </div>
  
</template>

<script setup lang="ts">
import './bitacora.css'
import { useBitacora } from './useBitacora'
import AutocompleteInput from '../common/AutocompleteInput.vue'

const {

  // --- Vistas y Navegación ---
  vistaActual,
  volverAlMenu,
  //manejarSeleccion,
  seleccion,
  irAEntrada,
  irASalida,
  irAMovedor,
  irAViaje,
  irAReporte,
  // --- Tabla de Bitácora (Historial) ---
  filtroSeleccionado,
  registrosFiltrados,
  registrosPaginados,
  paginaActual,
  totalPaginas,
  cargando,
  cambiarFiltro,

  // --- Flujo de Salida: Empleado ---
  empleadoId,
  buscarEmpleado,
  buscandoEmpleado,
  buscandoViaje,
  guardandoMovimiento,
  viajeCargado,
  datosEmpleado,
  mostrarCamposSalida,

  // --- Flujo de Salida: Unidad y Placas ---
  unidadSeleccionada,
  placasSeleccionadas,
  togglePlaca,
  guardarSalida,

  // --- Catálogos ---
  unidadesCatalogo,
  remolquesCatalogo,
  dollyCatalogo,
  placasUnidad,

  // --- Remolque #1 (R1) ---
  tieneR1,
  idR1,
  placasR1,
  r1TienePlacas,
  r1Cargado,
  r1ThermoEncendido,
  r1Temperatura,
  nivelCombustible,
  colorCombustible,
  setR1,
  toggleR1Placas,
  toggleR1Cargado,
  toggleR1Thermo,

  // --- Remolque #2 (R2) ---
  tieneR2,
  idR2,
  placasR2,
  r2Cargado,
  r2ThermoEncendido,
  r2Temperatura,
  nivelCombustibleR2,
  colorCombustibleR2,

  // --- Dolly ---
  idDolly,
  placasDolly,
  
  numeroViaje,
  buscarViaje,
  guardarViaje,
   cargarReporte,
   cargandoReporte,
   descargandoReporte,
   errorReporte,
   diasDisponibles,
   diaSeleccionado,
   totalRegistros,
   rangosReporte,
   actualizarRangos,
   actualizarRegistros,
   descargarReporteRango,

 } = useBitacora()
</script>