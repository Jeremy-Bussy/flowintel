import {display_toast} from '../toaster.js'

const { ref, onMounted } = Vue

export default{
    delimiters: ['[[', ']]'],
    props:{type_object: String},
    setup(props) {
        const all_connectors_list = ref([])
        const connector_instances_selected = ref([])
        const case_template_connectors_list = ref([])
        
        async function fetch_connectors(){
            const res = await fetch("/case/get_connectors")
            if(await res.status==404 ){
                display_toast(res)
            }else{
                let loc = await res.json()
                all_connectors_list.value = loc["connectors"]
            }
        }
        fetch_connectors()

        async function fetch_case_task_template_connector_instances(){
            let url

            if(props.type_object == "case_template"){
                url = "/templating/"+ window.location.pathname.split("/").slice(-1) +"/get_case_template_connector_instances"
            }

            const res = await fetch(url)
            
            if(await res.status==404){
                display_toast(res)
            }else{
                let loc = await res.json()
                connector_instances_selected.value = loc["connector_instances"].map(connector_instance => { 
                    return {
                        id: connector_instance.instance.id,
                        name: connector_instance.instance.name,
                        identifier: connector_instance.identifier
                    }
                })
                $('.select2-connect')
                    .val(connector_instances_selected.value.map(connector_selected => connector_selected.id.toString()))
                    .trigger('change')
            }
        }
        fetch_case_task_template_connector_instances()

        function save_identifier_on_manipulation_of_multiselect(id) {
            let connector_instance_index = connector_instances_selected.value.findIndex(c_i_s => c_i_s.id == id)

            if (connector_instance_index !== -1) {
                connector_instances_selected.value[connector_instance_index].identifier = event.target.value
            }
        }

		onMounted(() => {
            $('.select2-connect').select2({
                theme: 'bootstrap-5',
                dropdownParent: $("#add-connectors"),
                closeOnSelect: false
            })
            $('#connector_instances_select').on('change.select2', function (e) {
                let connector_instances_temp = []
                let loc = $(this).select2('data').map(item => item.id)

                for(let i in loc){
                    let connector_instance = connector_instances_selected.value.find(c_i_s => c_i_s.id == loc[i])
                    if(connector_instance){
                        // keep connector instance with identifier if already selected
                        connector_instances_temp.push(connector_instance)
                    } else {
                        for(let connectors in all_connectors_list.value){
                            for(let connector in all_connectors_list.value[connectors]){
                                if(loc[i] == all_connectors_list.value[connectors][connector].id){
                                    connector_instances_temp.push({
                                        "id": all_connectors_list.value[connectors][connector].id,
                                        "name": all_connectors_list.value[connectors][connector].name,
                                    })
                                }
                            }
                        }
                    }
                }
                connector_instances_selected.value = connector_instances_temp
            })
        })

        return {
            all_connectors_list,
            connector_instances_selected,
            case_template_connectors_list,
            save_identifier_on_manipulation_of_multiselect
        }
    },
    template: `
    <hr>
    <h5>Connectors</h5>
    <div class="modal-body" id="add-connectors">
        <div class="w-50">
            <select data-placeholder="Connectors" class="select2-connect form-control" multiple name="connector_instances" id="connector_instances_select">
                <template v-if="all_connectors_list">
                    <template v-for="(instances, connector) in all_connectors_list">
                        <optgroup :label="connector">
                            <option :value="[[instance.id]]" v-for="instance in instances" :selected="connector_instances_selected.find(c_i_s => c_i_s.id == instance.id)">[[instance.name]]</option>
                        </optgroup>
                    </template>
                </template>
            </select>
        </div>
        <div class="row" v-if="connector_instances_selected">
            <div class="mb-3 w-25" v-for="c_i_s in connector_instances_selected" >
                <label :for="'identifier_' + c_i_s.id">[[c_i_s.name]] Complement</label>
                <input :id="'identifier_' + c_i_s.id" class="form-control identifier" :name="'identifier_' + c_i_s.id" type="text" :value="c_i_s.identifier"
                @focusout=save_identifier_on_manipulation_of_multiselect(c_i_s.id)>
            </div>
        </div>
    </div>
    `
}