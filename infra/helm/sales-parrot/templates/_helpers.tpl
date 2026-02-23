{{/*
Expand the name of the chart.
*/}}
{{- define "sales-parrot.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "sales-parrot.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Chart label value.
*/}}
{{- define "sales-parrot.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Namespace — always use the value from global.namespace.
*/}}
{{- define "sales-parrot.namespace" -}}
{{- .Values.global.namespace }}
{{- end }}

{{/*
ECR registry prefix.
*/}}
{{- define "sales-parrot.ecrRegistry" -}}
{{- if .Values.global.ecrRegistry }}
{{- .Values.global.ecrRegistry }}
{{- else }}
{{- printf "%s.dkr.ecr.%s.amazonaws.com" .Values.global.awsAccountId .Values.global.awsRegion }}
{{- end }}
{{- end }}

{{/*
Common labels applied to every resource.
*/}}
{{- define "sales-parrot.commonLabels" -}}
helm.sh/chart: {{ include "sales-parrot.chart" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/part-of: sales-parrot
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
environment: {{ .Values.global.environment }}
{{- end }}

{{/*
Per-component labels.  Call with a dict: (include "sales-parrot.labels" (dict "component" "web" "root" .))
*/}}
{{- define "sales-parrot.labels" -}}
{{ include "sales-parrot.commonLabels" .root }}
app.kubernetes.io/name: {{ .component }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
app.kubernetes.io/component: {{ .component }}
{{- end }}

{{/*
Selector labels for a component.
*/}}
{{- define "sales-parrot.selectorLabels" -}}
app.kubernetes.io/name: {{ .component }}
app.kubernetes.io/instance: {{ .root.Release.Name }}
app.kubernetes.io/component: {{ .component }}
{{- end }}

{{/*
Security context shared across all pods — runs non-root with read-only rootfs.
*/}}
{{- define "sales-parrot.podSecurityContext" -}}
runAsNonRoot: true
runAsUser: 1000
runAsGroup: 1000
fsGroup: 1000
seccompProfile:
  type: RuntimeDefault
{{- end }}

{{/*
Container-level security context.
*/}}
{{- define "sales-parrot.containerSecurityContext" -}}
allowPrivilegeEscalation: false
readOnlyRootFilesystem: true
capabilities:
  drop:
    - ALL
{{- end }}

{{/*
Service account name.
*/}}
{{- define "sales-parrot.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "sales-parrot.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{/*
Image URI for a component.  Call with dict: (include "sales-parrot.image" (dict "registry" $registry "repository" "sales-parrot/web" "tag" "latest"))
*/}}
{{- define "sales-parrot.image" -}}
{{- printf "%s/%s:%s" .registry .repository .tag }}
{{- end }}

{{/*
Anti-affinity rule for a component — prefer spreading across nodes.
*/}}
{{- define "sales-parrot.antiAffinity" -}}
podAntiAffinity:
  preferredDuringSchedulingIgnoredDuringExecution:
    - weight: 100
      podAffinityTerm:
        labelSelector:
          matchExpressions:
            - key: app.kubernetes.io/component
              operator: In
              values:
                - {{ .component }}
        topologyKey: kubernetes.io/hostname
{{- end }}

{{/*
Topology spread constraints for a component.
*/}}
{{- define "sales-parrot.topologySpreadConstraints" -}}
- maxSkew: {{ .spread.maxSkew | default 1 }}
  topologyKey: {{ .spread.topologyKey | default "topology.kubernetes.io/zone" }}
  whenUnsatisfiable: {{ .spread.whenUnsatisfiable | default "DoNotSchedule" }}
  labelSelector:
    matchLabels:
      {{- include "sales-parrot.selectorLabels" (dict "component" .component "root" .root) | nindent 6 }}
{{- end }}
